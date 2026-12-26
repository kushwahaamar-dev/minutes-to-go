import { LINE_KINDS, type Door, type Leg, type Network } from "../core/types.ts";
import { metresPerUnit } from "./geo.ts";
import { STEPS } from "./graph.ts";

/** How far along a street its heading is read, in metres: far enough to ignore a kink at the junction. */
const READ_METRES = 20;
/** A bend of the same street that turns less than this is the same stretch. */
const BEND = 45;
/** A door closer to the street than this is "there". */
const AT_THE_DOOR = 3;
/** Within this many degrees of straight on, a door is ahead. */
const AHEAD = 30;

/** Degrees clockwise from north of the step from (x0, y0) to (x1, y1); y grows to the south. */
const bearing = (x0: number, y0: number, x1: number, y1: number) =>
  (Math.atan2(x1 - x0, y0 - y1) * 180) / Math.PI;

/** An angle brought into -180 to 180. */
const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

interface Stretch {
  name: number;
  kind: number;
  metres: number;
  /** The heading it sets out in, and the one it arrives with. */
  out: number;
  into: number;
}

/** The heading at the start of a run of points, read over the first READ_METRES of it. */
function headingOf(xs: number[], ys: number[]): number {
  const scale = metresPerUnit(ys[0]!);
  let reach = 1;
  while (
    reach < xs.length - 1 &&
    Math.hypot(xs[reach]! - xs[0]!, ys[reach]! - ys[0]!) * scale < READ_METRES
  )
    reach++;
  return bearing(xs[0]!, ys[0]!, xs[reach]!, ys[reach]!);
}

/**
 * The way as the streets it follows, in order, with the turn into each: from the lines the
 * walk went along, first to last, and the joint it began at. Streets that go on under one name
 * (or are of one kind when they have none), without a sharp bend, are one leg.
 */
export function legsOf(
  net: Pick<Network, "lines" | "joints">,
  names: readonly string[],
  start: number,
  route: number[],
  door: { x: number; y: number },
): { legs: Leg[]; door: Door } {
  const { a, b, first, x, y, kind, name, metres } = net.lines;
  const stretches: Stretch[] = [];
  let at = start;
  let lastX = net.joints.x[start]!;
  let lastY = net.joints.y[start]!;
  for (const line of route) {
    const forward = a[line] === at;
    const from = first[line]!;
    const to = first[line + 1]!;
    const xs: number[] = [];
    const ys: number[] = [];
    for (
      let p = forward ? from : to - 1;
      forward ? p < to : p >= from;
      p += forward ? 1 : -1
    ) {
      xs.push(x[p]!);
      ys.push(y[p]!);
    }
    const out = headingOf(xs, ys);
    const into = headingIn(xs, ys);
    stretches.push({
      name: name[line]!,
      kind: kind[line]!,
      metres: metres[line]!,
      out,
      into,
    });
    lastX = xs[xs.length - 1]!;
    lastY = ys[ys.length - 1]!;
    at = forward ? b[line]! : a[line]!;
  }

  const legs: (Leg & { into: number; id: number })[] = [];
  for (const s of stretches) {
    const prev = legs[legs.length - 1];
    const turn = prev ? wrap(s.out - prev.into) : 0;
    const steps = s.kind === STEPS;
    const same =
      prev &&
      (prev.kind === "steps") === steps &&
      prev.id === (s.name !== 0 ? s.name : -1 - s.kind) &&
      (steps || Math.abs(turn) < BEND);
    if (same) {
      prev.metres += s.metres;
      prev.into = s.into;
      continue;
    }
    legs.push({
      name: s.name !== 0 ? (names[s.name] ?? null) : null,
      kind: LINE_KINDS[s.kind]!,
      metres: s.metres,
      heading: s.out,
      turn,
      into: s.into,
      id: s.name !== 0 ? s.name : -1 - s.kind,
    });
  }

  const last = legs[legs.length - 1];
  const spur = Math.hypot(door.x - lastX, door.y - lastY) * metresPerUnit(lastY);
  let side: Door["side"] = "here";
  if (spur >= AT_THE_DOOR) {
    const facing = last ? last.into : bearing(lastX, lastY, door.x, door.y);
    const off = wrap(bearing(lastX, lastY, door.x, door.y) - facing);
    side = Math.abs(off) < AHEAD ? "ahead" : off > 0 ? "right" : "left";
  }
  return {
    legs: legs.map(({ into: _into, id: _id, ...leg }) => leg),
    door: { metres: spur, side },
  };
}

/** The heading at the end of a run of points, read back over the last READ_METRES of it. */
function headingIn(xs: number[], ys: number[]): number {
  const n = xs.length;
  const scale = metresPerUnit(ys[n - 1]!);
  let reach = n - 2;
  while (
    reach > 0 &&
    Math.hypot(xs[n - 1]! - xs[reach]!, ys[n - 1]! - ys[reach]!) * scale < READ_METRES
  )
    reach--;
  return bearing(xs[reach]!, ys[reach]!, xs[n - 1]!, ys[n - 1]!);
}
