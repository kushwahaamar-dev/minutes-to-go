/**
 * From OpenStreetMap ways to a graph: classify, cut at the city border, cut at
 * closed gates, make a joint wherever two ways meet or one ends.
 */
import { crossAt, lengthMetres, mercator, SegmentGrid } from "./geo.ts";
import type { Graph } from "./graph.ts";
import {
  classify,
  closedGate,
  isDropped,
  isSquare,
  LEVEL_ONLY,
  type Walkable,
} from "./rules.ts";
import type { OsmPoint, OsmSquare, OsmWay } from "./source.ts";

export interface Source {
  ways: OsmWay[];
  squares: OsmSquare[];
  gates: OsmPoint[];
  /** Polygons of the city border, [outer, hole, ...] with points [lon, lat]. null: no cut. */
  border: [number, number][][][] | null;
}

export interface Piece {
  id: number;
  ids: number[];
  x: number[];
  y: number[];
  way: Walkable;
}

export interface Prepared {
  graph: Graph;
  /** Vertex of an OpenStreetMap node on the ground, if the node is a joint. */
  vertexOf: Map<number, number>;
  squares: { rings: { ids: number[]; x: number[]; y: number[] }[] }[];
  dropped: Map<string, number>;
}

class Border {
  private rings: { x: number[]; y: number[] }[] = [];
  private grid: SegmentGrid;
  private edges: [number, number][] = [];
  private bands = new Map<number, number[]>();
  private band: number;

  constructor(polys: [number, number][][][], cell: number) {
    this.grid = new SegmentGrid(cell);
    this.band = cell;
    for (const poly of polys)
      for (const ring of poly) {
        const x: number[] = [];
        const y: number[] = [];
        for (const [lon, lat] of ring) {
          const [px, py] = mercator(lon, lat);
          x.push(px);
          y.push(py);
        }
        const r = this.rings.length;
        this.rings.push({ x, y });
        for (let i = 0; i + 1 < x.length; i++) {
          const id = this.edges.length;
          this.edges.push([r, i]);
          this.grid.add(id, x[i]!, y[i]!, x[i + 1]!, y[i + 1]!);
          for (
            let b = Math.floor(Math.min(y[i]!, y[i + 1]!) / cell);
            b <= Math.floor(Math.max(y[i]!, y[i + 1]!) / cell);
            b++
          ) {
            const list = this.bands.get(b);
            if (list) list.push(id);
            else this.bands.set(b, [id]);
          }
        }
      }
  }

  contains(px: number, py: number): boolean {
    let yes = false;
    for (const id of this.bands.get(Math.floor(py / this.band)) ?? []) {
      const [r, i] = this.edges[id]!;
      const ring = this.rings[r]!;
      const xi = ring.x[i]!;
      const yi = ring.y[i]!;
      const xj = ring.x[i + 1]!;
      const yj = ring.y[i + 1]!;
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)
        yes = !yes;
    }
    return yes;
  }

  /** Where the segment crosses the border, as distances along it between 0 and 1, in order. */
  crossings(x0: number, y0: number, x1: number, y1: number): number[] {
    const out: number[] = [];
    for (const id of this.grid.near(x0, y0, x1, y1)) {
      const [r, i] = this.edges[id]!;
      const ring = this.rings[r]!;
      const t = crossAt(
        x0,
        y0,
        x1,
        y1,
        ring.x[i]!,
        ring.y[i]!,
        ring.x[i + 1]!,
        ring.y[i + 1]!,
      );
      if (t !== null && t > 1e-9 && t < 1 - 1e-9) out.push(t);
    }
    return out.sort((a, b) => a - b);
  }
}

let fresh = 0;
const newId = (): number => --fresh;

function clip(border: Border | null, ids: number[], x: number[], y: number[]): Part[] {
  if (!border) return [{ ids, x, y }];
  const pieces: Part[] = [];
  let state = border.contains(x[0]!, y[0]!);
  let cur: Part | null = state ? { ids: [ids[0]!], x: [x[0]!], y: [y[0]!] } : null;
  for (let i = 0; i + 1 < x.length; i++) {
    for (const t of border.crossings(x[i]!, y[i]!, x[i + 1]!, y[i + 1]!)) {
      const px = x[i]! + t * (x[i + 1]! - x[i]!);
      const py = y[i]! + t * (y[i + 1]! - y[i]!);
      if (state) {
        cur!.ids.push(newId());
        cur!.x.push(px);
        cur!.y.push(py);
        pieces.push(cur!);
        cur = null;
      } else cur = { ids: [newId()], x: [px], y: [py] };
      state = !state;
    }
    if (state) {
      if (!cur) cur = { ids: [ids[i]!], x: [x[i]!], y: [y[i]!] };
      cur.ids.push(ids[i + 1]!);
      cur.x.push(x[i + 1]!);
      cur.y.push(y[i + 1]!);
    }
  }
  if (cur) pieces.push(cur);
  return pieces.filter((p) => p.ids.length >= 2);
}

type Part = { ids: number[]; x: number[]; y: number[] };

/** A closed gate ends the ways on both sides of it, and the ends do not meet. */
function splitAtGates(c: Part, blocked: Set<number>): Part[] {
  if (!c.ids.some((n) => blocked.has(n))) return [c];
  const out: Part[] = [];
  let cur: Part = {
    ids: [blocked.has(c.ids[0]!) ? newId() : c.ids[0]!],
    x: [c.x[0]!],
    y: [c.y[0]!],
  };
  const last = c.ids.length - 1;
  for (let i = 1; i <= last; i++) {
    const shut = blocked.has(c.ids[i]!);
    cur.ids.push(shut ? newId() : c.ids[i]!);
    cur.x.push(c.x[i]!);
    cur.y.push(c.y[i]!);
    if (shut && i < last) {
      out.push(cur);
      cur = { ids: [newId()], x: [c.x[i]!], y: [c.y[i]!] };
    }
  }
  out.push(cur);
  return out.filter((p) => p.ids.length >= 2);
}

const key = (node: number, layer: number): number => node * 16 + layer + 8;

export function prepare(src: Source, mpu: number): Prepared {
  const dropped = new Map<string, number>();
  const border = src.border ? new Border(src.border, 500 / mpu) : null;
  const blocked = new Set(src.gates.filter((g) => closedGate(g.tags)).map((g) => g.id));

  // 1. keep what people walk on, cut at the border and at closed gates
  const pieces: Piece[] = [];
  const kept = (w: OsmWay, way: Walkable) => {
    const x: number[] = [];
    const y: number[] = [];
    for (const [lon, lat] of w.xy) {
      const [px, py] = mercator(lon, lat);
      x.push(px);
      y.push(py);
    }
    if (x.length !== w.nodes.length) return;
    for (const c of clip(border, w.nodes, x, y))
      for (const part of splitAtGates(c, blocked))
        pieces.push({ id: w.id, ...part, way });
  };
  const levelOnly: OsmWay[] = [];
  const layered = new Map<number, number>();
  for (const w of src.ways) {
    const way = classify(w.tags);
    if (way === null) continue;
    if (isDropped(way)) {
      if (way.drop === LEVEL_ONLY) levelOnly.push(w);
      else dropped.set(way.drop, (dropped.get(way.drop) ?? 0) + 1);
      continue;
    }
    if (way.layer !== 0) {
      layered.set(w.nodes[0]!, way.layer);
      layered.set(w.nodes.at(-1)!, way.layer);
    }
    kept(w, way);
  }
  // A way with only a level is indoors, except the ramp that meets the end of an underpass or a bridge.
  let indoors = 0;
  for (const w of levelOnly) {
    const ramp = layered.get(w.nodes[0]!) ?? layered.get(w.nodes.at(-1)!);
    const way = ramp === undefined ? null : classify(w.tags, ramp);
    if (way !== null && !isDropped(way)) kept(w, way);
    else indoors++;
  }
  if (indoors) dropped.set(LEVEL_ONLY, indoors);

  // 2. which nodes are joints
  const ends = new Map<number, number>();
  const mids = new Map<number, number>();
  // Ways that share a node meet there, whatever level each is drawn on. Where all of them go on through it and
  // none is a crossing, they stay on their levels: a bridge tied to the street under it by mistake looks like that.
  const met = new Set<number>();
  for (const p of pieces) {
    const beside = p.way.role === "crossing" || p.way.role === "sidewalk";
    p.ids.forEach((n, i) => {
      if (beside || i === 0 || i === p.ids.length - 1) met.add(n);
    });
  }
  const keys = pieces.map((p) => p.ids.map((n) => key(n, met.has(n) ? 0 : p.way.layer)));
  keys.forEach((ks) => {
    ks.forEach((k, i) => {
      const end = i === 0 || i === ks.length - 1;
      const m = end ? ends : mids;
      m.set(k, (m.get(k) ?? 0) + 1);
    });
  });
  const ringKeys = new Set<number>();
  const squares: Prepared["squares"] = [];
  for (const s of src.squares) {
    if (!isSquare(s.tags)) continue;
    for (const poly of s.polys) {
      const rings = poly.map((ring) => {
        const ids: number[] = [];
        const x: number[] = [];
        const y: number[] = [];
        for (const [n, lon, lat] of ring) {
          const [px, py] = mercator(lon, lat);
          ids.push(n);
          x.push(px);
          y.push(py);
          ringKeys.add(key(n, 0));
        }
        return { ids, x, y };
      });
      squares.push({ rings });
    }
  }
  const isJoint = (k: number): boolean => {
    const e = ends.get(k) ?? 0;
    const m = mids.get(k) ?? 0;
    return e >= 1 || m >= 2 || (m >= 1 && ringKeys.has(k));
  };

  // 3. edges between joints
  const g: Graph = { vx: [], vy: [], edges: [] };
  const vertexOfKey = new Map<number, number>();
  const vertex = (k: number, px: number, py: number): number => {
    let v = vertexOfKey.get(k);
    if (v === undefined) {
      v = g.vx.length;
      g.vx.push(px);
      g.vy.push(py);
      vertexOfKey.set(k, v);
    }
    return v;
  };
  pieces.forEach((p, pi) => {
    const ks = keys[pi]!;
    let from = 0;
    for (let i = 1; i < ks.length; i++) {
      if (i < ks.length - 1 && !isJoint(ks[i]!)) continue;
      const x = p.x.slice(from, i + 1);
      const y = p.y.slice(from, i + 1);
      const a = vertex(ks[from]!, x[0]!, y[0]!);
      const b = vertex(ks[i]!, x[x.length - 1]!, y[y.length - 1]!);
      const metres = lengthMetres(x, y);
      if (!(a === b && metres < 3))
        g.edges.push({
          a,
          b,
          x,
          y,
          kind: p.way.kind,
          role: p.way.role,
          layer: p.way.layer,
          name: p.way.name,
          metres,
          live: true,
        });
      from = i;
    }
  });
  const vertexOf = new Map<number, number>();
  for (const [k, v] of vertexOfKey) if (k % 16 === 8) vertexOf.set((k - 8) / 16, v);
  return { graph: g, vertexOf, squares, dropped };
}
