/** Labels for the picture and spots to search for. */
import type { Label, Lines, Spot } from "../../src/core/types.ts";
import { QUANTUM } from "../../src/city/sections.ts";
import { hilbert, mercator, SegmentGrid } from "./geo.ts";
import type { Extract } from "./source.ts";

const snap = (v: number): number => Math.round(v / QUANTUM) * QUANTUM;
const SUBWAY = new Set(["subway", "light_rail", "monorail", "tram", "funicular"]);

interface Found {
  text: string;
  x: number;
  y: number;
}

const at = (lon: number, lat: number): Found => {
  const [x, y] = mercator(lon, lat);
  return { text: "", x: snap(x), y: snap(y) };
};

/** One of each name, when others of the same name lie within `metres`. */
function dedupe<T extends { text: string; x: number; y: number }>(
  items: T[],
  reach: number,
): T[] {
  const grid = new SegmentGrid(reach);
  const kept: T[] = [];
  for (const it of items) {
    const near = grid.near(it.x - reach, it.y - reach, it.x + reach, it.y + reach);
    if (
      near.some(
        (i) =>
          kept[i]!.text === it.text &&
          Math.hypot(kept[i]!.x - it.x, kept[i]!.y - it.y) < reach,
      )
    )
      continue;
    grid.add(kept.length, it.x, it.y, it.x, it.y);
    kept.push(it);
  }
  return kept;
}

function parkRank(m2: number): number {
  return m2 >= 1_000_000
    ? 1
    : m2 >= 200_000
      ? 2
      : m2 >= 40_000
        ? 3
        : m2 >= 10_000
          ? 4
          : 5;
}

function waterRank(m2: number): number | null {
  return m2 >= 1_000_000 ? 1 : m2 >= 100_000 ? 2 : m2 >= 10_000 ? 3 : null;
}

export function labelsOf(extract: Extract, mpu: number): Label[] {
  const out: Label[] = [];
  const reach = 150 / mpu;
  for (const p of extract.points) {
    const name = p.tags.name;
    if (!name) continue;
    const { x, y } = at(p.lon, p.lat);
    const place = p.tags.place;
    if (place === "borough" || place === "city_district")
      out.push({ text: name, x, y, kind: "district", rank: 0 });
    else if (place === "suburb")
      out.push({ text: name, x, y, kind: "district", rank: 1 });
    else if (place === "quarter")
      out.push({ text: name, x, y, kind: "quarter", rank: 2 });
    else if (place === "neighbourhood")
      out.push({ text: name, x, y, kind: "quarter", rank: 3 });
    else if (
      p.tags.railway === "station" ||
      p.tags.public_transport === "station" ||
      p.tags.railway === "halt"
    ) {
      const light =
        SUBWAY.has(p.tags.station ?? "") ||
        p.tags.subway === "yes" ||
        p.tags.light_rail === "yes";
      out.push({
        text: name,
        x,
        y,
        kind: "station",
        rank: light ? 4 : p.tags.railway === "halt" ? 3 : 2,
      });
    }
  }
  for (const a of extract.areas) {
    const { x, y } = at(a.lon, a.lat);
    if (a.kind === "green" && a.m2 >= 10_000)
      out.push({ text: a.name, x, y, kind: "park", rank: parkRank(a.m2) });
    if (a.kind === "water") {
      const rank = waterRank(a.m2);
      if (rank !== null) out.push({ text: a.name, x, y, kind: "water", rank });
    }
  }
  const stations = dedupe(
    out.filter((l) => l.kind === "station"),
    reach,
  );
  const rest = out.filter((l) => l.kind !== "station");
  return [...rest, ...stations].sort((p, q) => p.rank - q.rank);
}

const SIGHT = (t: Record<string, string>): boolean =>
  ["attraction", "museum", "gallery", "viewpoint", "zoo", "theme_park"].includes(
    t.tourism ?? "",
  ) || t.historic !== undefined;

export function spotsOf(
  extract: Extract,
  lines: Lines,
  names: string[],
  labels: Label[],
  mpu: number,
  maxStreets: number,
): Spot[] {
  const found: Spot[] = [];
  const add = (
    text: string | undefined,
    kind: Spot["kind"],
    lon: number,
    lat: number,
  ) => {
    if (!text) return;
    const { x, y } = at(lon, lat);
    found.push({ text, area: null, kind, x, y });
  };
  for (const p of extract.points) {
    const t = p.tags;
    if (
      t.railway === "station" ||
      t.public_transport === "station" ||
      t.railway === "halt"
    )
      add(t.name, "station", p.lon, p.lat);
    else if (t.place === "square") add(t.name, "square", p.lon, p.lat);
    else if (SIGHT(t)) add(t.name, "sight", p.lon, p.lat);
    else if (
      ["borough", "city_district", "suburb", "quarter", "neighbourhood"].includes(
        t.place ?? "",
      )
    )
      add(t.name, "quarter", p.lon, p.lat);
  }
  for (const s of extract.squares) {
    if (!s.tags.name) continue;
    const ring = s.polys[0]?.[0];
    if (!ring || ring.length === 0) continue;
    add(
      s.tags.name,
      "square",
      ring.reduce((a, p) => a + p[1], 0) / ring.length,
      ring.reduce((a, p) => a + p[2], 0) / ring.length,
    );
  }
  for (const a of extract.areas)
    if (a.kind === "green" && a.m2 >= 3000) add(a.name, "park", a.lon, a.lat);
  const named = dedupe(found, 120 / mpu);

  const streets = streetSpots(lines, names).slice(0, maxStreets);
  const all = [...named, ...streets];

  // Names that exist twice get the area they lie in.
  const count = new Map<string, number>();
  for (const s of all) count.set(s.text, (count.get(s.text) ?? 0) + 1);
  const where = areaFinder(labels, mpu);
  for (const s of all) if (count.get(s.text)! > 1) s.area = where(s.x, s.y);
  return all.sort((p, q) => hilbert(p.x, p.y) - hilbert(q.x, q.y));
}

function areaFinder(
  labels: Label[],
  mpu: number,
): (x: number, y: number) => string | null {
  const cell = 2000 / mpu;
  const grid = new SegmentGrid(cell);
  const list = labels
    .filter((l) => l.kind === "district" || l.kind === "quarter")
    .filter((l) => l.rank <= 2);
  list.forEach((l, i) => grid.add(i, l.x, l.y, l.x, l.y));
  return (x, y) => {
    for (const r of [1, 3, 8]) {
      let best: Label | null = null;
      let bd = Infinity;
      for (const i of grid.near(x - r * cell, y - r * cell, x + r * cell, y + r * cell)) {
        const l = list[i]!;
        const d = Math.hypot(l.x - x, l.y - y);
        if (d < bd) {
          bd = d;
          best = l;
        }
      }
      if (best) return best.text;
    }
    return null;
  };
}

/** One spot for each stretch of a named street that is joined up, the longest first. */
function streetSpots(lines: Lines, names: string[]): Spot[] {
  const parent = new Map<number, number>();
  const find = (v: number): number => {
    let r = v;
    while (parent.get(r) !== r) r = parent.get(r)!;
    parent.set(v, r);
    return r;
  };
  const owner = new Map<string, number>();
  const n = lines.a.length;
  for (let i = 0; i < n; i++) {
    const nm = lines.name[i]!;
    if (nm === 0) continue;
    parent.set(i, i);
    for (const j of [lines.a[i]!, lines.b[i]!]) {
      const k = `${nm}:${j}`;
      const o = owner.get(k);
      if (o === undefined) owner.set(k, i);
      else parent.set(find(i), find(o));
    }
  }
  const groups = new Map<number, number[]>();
  for (const i of parent.keys()) {
    const r = find(i);
    const list = groups.get(r);
    if (list) list.push(i);
    else groups.set(r, [i]);
  }
  const out: { spot: Spot; metres: number }[] = [];
  for (const members of groups.values()) {
    let metres = 0;
    let best = members[0]!;
    for (const i of members) {
      metres += lines.metres[i]!;
      if (lines.metres[i]! > lines.metres[best]!) best = i;
    }
    if (metres < 100) continue;
    const lo = lines.first[best]!;
    const hi = lines.first[best + 1]! - 1;
    const mid = lo + Math.floor((hi - lo) / 2);
    out.push({
      spot: {
        text: names[lines.name[best]!]!,
        area: null,
        kind: "street",
        x: lines.x[mid]!,
        y: lines.y[mid]!,
      },
      metres,
    });
  }
  return out.sort((p, q) => q.metres - p.metres).map((o) => o.spot);
}
