/** Which ways people may walk on, and what kind of line each one is. */
import type { Tags } from "./source.ts";

export type Role = "road" | "path" | "steps" | "sidewalk" | "crossing" | "square";
export type Kind = "street" | "main" | "path" | "steps" | "square" | "bridge";

export interface Walkable {
  role: Role;
  kind: Kind;
  /** Which level it lies on: bridges above 0, tunnels below. */
  layer: number;
  name: string;
}

/** Why a way is dropped when it is a road nobody may walk along. */
export const CARS_ONLY = "cars only";
/** Why a way is dropped when its only sign of being indoors is a level other than 0. */
export const LEVEL_ONLY = "level only";

export type Dropped = { drop: string };

const PATHS = new Set(["footway", "path", "track", "bridleway", "cycleway"]);
const STREETS = new Set([
  "residential",
  "living_street",
  "service",
  "unclassified",
  "road",
  "tertiary",
  "tertiary_link",
  "pedestrian",
]);
const MAINS = new Set([
  "secondary",
  "secondary_link",
  "primary",
  "primary_link",
  "trunk",
  "trunk_link",
]);
const MOTORWAYS = new Set(["motorway", "motorway_link"]);
const FOOT_YES = new Set(["yes", "designated", "permissive"]);
const NO_FOOT = new Set([
  "no",
  "private",
  "use_sidepath",
  "discouraged",
  "permit",
  "customers",
]);
const NO_ACCESS = new Set([
  "private",
  "no",
  "customers",
  "delivery",
  "permit",
  "agricultural",
  "forestry",
  "military",
]);
const SIDEWALK_TAG = new Set(["both", "left", "right", "yes", "separate"]);

export const isDropped = (v: Walkable | Dropped | null): v is Dropped =>
  v !== null && "drop" in v;

function words(v: string | undefined): string[] {
  return v ? v.split(";").map((s) => s.trim()) : [];
}

export function layerOf(t: Tags): number {
  const n = Number(words(t.layer)[0]);
  const given =
    t.layer !== undefined && Number.isFinite(n)
      ? Math.max(-5, Math.min(5, Math.round(n)))
      : null;
  if (given !== null && given !== 0) return given;
  if (t.bridge && t.bridge !== "no") return 1;
  if (t.tunnel && t.tunnel !== "no" && t.tunnel !== "building_passage") return -1;
  return 0;
}

/** OpenStreetMap writes two names of one street as "A;B". The first is used. */
export const streetName = (raw: string): string => raw.split(";")[0]!.trim();

/** They bar cars. People walk round them, so their lock says nothing about people. */
const BOOMS = new Set(["lift_gate", "swing_gate"]);

/** A gate nobody on foot gets through. As with ways, what it says about people goes first. */
export function closedGate(t: Tags): boolean {
  if (t.foot !== undefined && FOOT_YES.has(t.foot)) return false;
  if (t.foot !== undefined && NO_FOOT.has(t.foot)) return true;
  if (t.access === "private" || t.access === "no") return true;
  return t.locked === "yes" && !BOOMS.has(t.barrier ?? "");
}

export function isSquare(t: Tags): boolean {
  return (
    t.place === "square" ||
    (t.area === "yes" && (t.highway === "pedestrian" || t.highway === "footway"))
  );
}

const hasPavement = (t: Tags): boolean =>
  ["sidewalk", "sidewalk:both", "sidewalk:left", "sidewalk:right"].some(
    (k) => t[k] !== undefined && SIDEWALK_TAG.has(t[k]!),
  );

/**
 * null: not a way for people at all. A way that only has a `level` is taken to be indoors, unless
 * `ramp` says it continues an underpass or a bridge, and which layer that one is on.
 */
export function classify(t: Tags, ramp = 0): Walkable | Dropped | null {
  const hw = t.highway;
  if (hw === undefined) return null;
  let kind: Kind;
  let role: Role;
  if (hw === "steps") [kind, role] = ["steps", "steps"];
  else if (PATHS.has(hw)) [kind, role] = ["path", "path"];
  else if (STREETS.has(hw)) [kind, role] = ["street", "road"];
  else if (MAINS.has(hw) || MOTORWAYS.has(hw)) [kind, role] = ["main", "road"];
  else if (hw === "corridor") return { drop: "indoor" };
  else return null;

  if (t.area === "yes") return { drop: "area" };
  if (t.conveying && t.conveying !== "no") return { drop: "moving walkway" };
  const footOk = t.foot !== undefined && FOOT_YES.has(t.foot);
  if (t.foot !== undefined && NO_FOOT.has(t.foot)) return { drop: "foot not allowed" };
  if (hw === "bridleway" && !footOk) return { drop: "bridleway" };
  if (hw === "cycleway" && !footOk && !hasPavement(t)) return { drop: "cycle path" };
  const road = role === "road";
  if (
    !footOk &&
    t.access !== undefined &&
    (NO_ACCESS.has(t.access) || (!road && t.access === "destination"))
  )
    return { drop: "access" };
  if (t.indoor === "yes" || t.indoor === "room" || t.indoor === "area")
    return { drop: "indoor" };
  let layer = layerOf(t);
  if (
    words(t.level).some((w) => Number(w) !== 0) &&
    layer === 0 &&
    t.tunnel === undefined
  ) {
    if (ramp === 0) return { drop: LEVEL_ONLY };
    layer = ramp;
  }
  if (
    hw === "service" &&
    (t.service === "driveway" ||
      t.service === "drive-through" ||
      t.service === "parking_aisle")
  )
    return { drop: "driveway" };
  if (road && !footOk) {
    if (MOTORWAYS.has(hw) || t.motorroad === "yes" || t.expressway === "yes")
      return { drop: CARS_ONLY };
    const none = (k: string) => t[k] === "no" || t[k] === "none";
    if (
      kind === "main" &&
      !hasPavement(t) &&
      (none("sidewalk") ||
        none("sidewalk:both") ||
        (none("sidewalk:left") && none("sidewalk:right")))
    )
      return { drop: "main road without a pavement" };
    if (layer < 0 && !hasPavement(t) && (kind === "main" || hw === "service"))
      return { drop: "road tunnel" };
  }

  if (role === "path" && hw === "footway") {
    if (t.footway === "sidewalk") role = "sidewalk";
    else if (
      t.footway === "crossing" ||
      t.footway === "traffic_island" ||
      t.crossing !== undefined
    )
      role = "crossing";
  } else if (hw === "cycleway" && t.cycleway === "crossing") role = "crossing";
  if (role === "path" && hw === "path" && t.footway === "crossing") role = "crossing";

  if (layer > 0 && kind !== "steps") kind = "bridge";
  return { role, kind, layer, name: streetName(t.name ?? "") };
}
