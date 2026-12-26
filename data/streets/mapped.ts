/** Public toilets on OpenStreetMap, read into the contract's Toilet. */
import type { Toilet, ToiletKind } from "../../src/core/types.ts";
import { inside, mercator } from "./geo.ts";
import type { Extract, OsmPoint, Tags } from "./source.ts";

const CLOSED = new Set(["private", "no", "permit", "delivery"]);

const word = (re: RegExp, t: Tags): boolean =>
  re.test(`${t.name ?? ""} ${t.operator ?? ""}`);

function yesNo(v: string | undefined): boolean | null {
  if (v === "yes" || v === "designated") return true;
  if (v === "no") return false;
  return null;
}

type Ring = { x: number[]; y: number[]; box: [number, number, number, number] };

function greens(extract: Extract): Ring[] {
  const out: Ring[] = [];
  for (const g of extract.ground)
    if (g.kind === "green")
      for (const poly of g.polys) {
        const x: number[] = [];
        const y: number[] = [];
        for (const [lon, lat] of poly[0]!) {
          const [px, py] = mercator(lon, lat);
          x.push(px);
          y.push(py);
        }
        out.push({
          x,
          y,
          box: [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)],
        });
      }
  return out;
}

function kindOf(p: OsmPoint, parks: Ring[]): ToiletKind {
  const t = p.tags;
  if (word(/friedhof|cimeti[eè]re|cemetery|cementerio/i, t)) return "cemetery";
  if (word(/bibliot|library/i, t)) return "library";
  if (
    word(/bahnhof|\bgare\b|station|metro|u-bahn|s-bahn/i, t) ||
    t.railway ||
    t.public_transport
  )
    return "station";
  if (word(/march[eé]|markt|market/i, t)) return "market";
  if (
    t.indoor === "yes" ||
    t.level !== undefined ||
    t.location === "indoor" ||
    t.building !== undefined
  )
    return "building";
  const [px, py] = mercator(p.lon, p.lat);
  for (const r of parks)
    if (
      px >= r.box[0] &&
      px <= r.box[2] &&
      py >= r.box[1] &&
      py <= r.box[3] &&
      inside([r], px, py)
    )
      return "park";
  return "street";
}

export function mappedToilets(extract: Extract): Toilet[] {
  const parks = greens(extract);
  const out: Toilet[] = [];
  for (const p of extract.points) {
    const t = p.tags;
    if (t.amenity !== "toilets") continue;
    if (t.access !== undefined && CLOSED.has(t.access)) continue;
    const raw = t.opening_hours ?? null;
    out.push({
      id: `osm:${p.osm}`,
      from: "osm",
      name: t.name ?? "",
      where: t["addr:street"]
        ? [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ")
        : null,
      lon: p.lon,
      lat: p.lat,
      kind: kindOf(p, parks),
      working: true,
      note: null,
      hours: { raw, read: raw === null ? "none" : "unread", seasons: [], holidays: null },
      access: t.access === "customers" ? "customers" : "public",
      urinalOnly: t["toilets:type"] === "urinal" || t["toilets:position"] === "urinal",
      free: t.fee === "no" ? true : t.fee === "yes" ? false : null,
      price: t.charge ?? null,
      stepFree: yesNo(t.wheelchair ?? t["toilets:wheelchair"]),
      baby: yesNo(t.changing_table),
      touched: p.ts || null,
      link: `https://www.openstreetmap.org/${p.osm}`,
    });
  }
  return out;
}
