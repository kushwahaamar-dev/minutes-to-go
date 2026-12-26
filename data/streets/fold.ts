/**
 * Pavements and crossings mapped beside a street would draw it three times.
 * A pavement that runs along a street is taken out and everything that met it
 * is joined to the street instead. A crossing or a square line is taken out
 * only when the rest of the network already gets from its one end to its other
 * about as fast, so a crossing that is the only link stays.
 */
import { lengthMetres, SegmentGrid, toSegment } from "./geo.ts";
import { incidence, Router, type Edge, type Graph } from "./graph.ts";
import type { Role } from "./rules.ts";

/** A pavement is looked for this far from the street's own line. */
const REACH = 28;
const PARALLEL = Math.cos((40 * Math.PI) / 180);
const MATCHED = 0.85;
/** Joints on a street closer than this are one joint. */
const SNAP = 3;

interface Hit {
  edge: number;
  seg: number;
  t: number;
  d: number;
  /** Which way the street runs there, as a unit vector. */
  ux: number;
  uy: number;
}

export interface FoldStats {
  pavements: number;
  pavementMetres: number;
  moved: number;
}

class Streets {
  private grid: SegmentGrid;
  private segs: [number, number][] = [];
  private g: Graph;
  private reach: number;

  constructor(g: Graph, reach: number) {
    this.g = g;
    this.reach = reach;
    this.grid = new SegmentGrid(reach * 2);
    g.edges.forEach((e, i) => {
      if (!e.live || e.role !== "road") return;
      for (let s = 0; s + 1 < e.x.length; s++) {
        this.grid.add(this.segs.length, e.x[s]!, e.y[s]!, e.x[s + 1]!, e.y[s + 1]!);
        this.segs.push([i, s]);
      }
    });
  }

  nearest(px: number, py: number, layer: number): Hit | null {
    let best: Hit | null = null;
    for (const id of this.grid.near(
      px - this.reach,
      py - this.reach,
      px + this.reach,
      py + this.reach,
    )) {
      const [ei, s] = this.segs[id]!;
      const e = this.g.edges[ei]!;
      if (e.layer !== layer) continue;
      const ax = e.x[s]!;
      const ay = e.y[s]!;
      const bx = e.x[s + 1]!;
      const by = e.y[s + 1]!;
      const { d, t } = toSegment(px, py, ax, ay, bx, by);
      if (d <= this.reach && (best === null || d < best.d)) {
        const len = Math.hypot(bx - ax, by - ay) || 1;
        best = { edge: ei, seg: s, t, d, ux: (bx - ax) / len, uy: (by - ay) / len };
      }
    }
    return best;
  }
}

/** Distance along an edge's line from its first point to where `hit` falls, in world units. */
function along(e: Edge, hit: Hit): number {
  let s = 0;
  for (let i = 0; i < hit.seg; i++)
    s += Math.hypot(e.x[i + 1]! - e.x[i]!, e.y[i + 1]! - e.y[i]!);
  return (
    s +
    hit.t *
      Math.hypot(e.x[hit.seg + 1]! - e.x[hit.seg]!, e.y[hit.seg + 1]! - e.y[hit.seg]!)
  );
}

function pointAt(e: Edge, s: number): [number, number, number] {
  let rest = s;
  for (let i = 0; i + 1 < e.x.length; i++) {
    const len = Math.hypot(e.x[i + 1]! - e.x[i]!, e.y[i + 1]! - e.y[i]!);
    if (rest <= len || i + 2 === e.x.length) {
      const t = len === 0 ? 0 : Math.min(1, rest / len);
      return [
        e.x[i]! + t * (e.x[i + 1]! - e.x[i]!),
        e.y[i]! + t * (e.y[i + 1]! - e.y[i]!),
        i,
      ];
    }
    rest -= len;
  }
  return [e.x[0]!, e.y[0]!, 0];
}

function runsAlong(
  streets: Streets,
  e: Edge,
  step: number,
): { ok: boolean; hits: (Hit | null)[] } {
  const hits: (Hit | null)[] = [];
  let matched = 0;
  let total = 0;
  for (let i = 0; i + 1 < e.x.length; i++) {
    const dx = e.x[i + 1]! - e.x[i]!;
    const dy = e.y[i + 1]! - e.y[i]!;
    const len = Math.hypot(dx, dy);
    if (len === 0) continue;
    const n = Math.max(1, Math.ceil(len / step));
    for (let k = 0; k <= n; k++) {
      const h = streets.nearest(e.x[i]! + (dx * k) / n, e.y[i]! + (dy * k) / n, e.layer);
      if (k === 0 && i === 0) hits.push(h);
      if (k === n && i + 2 === e.x.length) hits.push(h);
      if (k === n) continue;
      total += len / n;
      if (h && Math.abs(h.ux * (dx / len) + h.uy * (dy / len)) >= PARALLEL)
        matched += len / n;
    }
  }
  const ends = hits.length === 2 && hits[0] !== null && hits[1] !== null;
  return { ok: ends && total > 0 && matched / total >= MATCHED, hits };
}

export function foldPavements(g: Graph, mpu: number): FoldStats {
  const stats: FoldStats = { pavements: 0, pavementMetres: 0, moved: 0 };
  const inc = incidence(g);
  const streets = new Streets(g, REACH / mpu);
  const step = 8 / mpu;

  const attach = new Map<number, Hit>();
  const gone: number[] = [];
  g.edges.forEach((e, i) => {
    if (!e.live || e.role !== "sidewalk") return;
    const run = runsAlong(streets, e, step);
    if (!run.ok) return;
    gone.push(i);
    if (!attach.has(e.a)) attach.set(e.a, run.hits[0]!);
    if (!attach.has(e.b)) attach.set(e.b, run.hits[1]!);
  });
  for (const i of gone) {
    g.edges[i]!.live = false;
    stats.pavements++;
    stats.pavementMetres += g.edges[i]!.metres;
  }

  // Where each pavement end lands on its street. A vertex that is already on a street stays.
  const cuts = new Map<number, { s: number; v: number }[]>();
  const target = new Map<number, number>();
  for (const [v, hit] of attach) {
    const live = inc[v]!.filter((ei) => g.edges[ei]!.live);
    if (live.length === 0) continue;
    if (live.some((ei) => g.edges[ei]!.role === "road")) continue;
    const road = g.edges[hit.edge]!;
    const list = cuts.get(hit.edge) ?? [];
    list.push({ s: along(road, hit), v });
    cuts.set(hit.edge, list);
  }

  const snap = SNAP / mpu;
  for (const [ei, list] of cuts) {
    const road = g.edges[ei]!;
    list.sort((p, q) => p.s - q.s);
    const total = lengthUnits(road);
    const stops: { s: number; vertex: number }[] = [];
    for (const { s, v } of list) {
      let vertex: number;
      if (s < snap) vertex = road.a;
      else if (total - s < snap) vertex = road.b;
      else {
        const last = stops[stops.length - 1];
        if (last && s - last.s < snap && last.vertex !== road.a) vertex = last.vertex;
        else {
          const [px, py] = pointAt(road, s);
          vertex = g.vx.length;
          g.vx.push(px);
          g.vy.push(py);
          stops.push({ s, vertex });
        }
      }
      target.set(v, vertex);
    }
    splitEdge(g, ei, stops);
  }

  for (const e of g.edges) {
    if (!e.live) continue;
    for (const end of ["a", "b"] as const) {
      const q = target.get(e[end]);
      if (q === undefined || q === e[end]) continue;
      const vx = g.vx[e[end]]!;
      const vy = g.vy[e[end]]!;
      const gap = Math.hypot(g.vx[q]! - vx, g.vy[q]! - vy);
      if (end === "a") {
        if (gap > 0) {
          e.x.unshift(g.vx[q]!);
          e.y.unshift(g.vy[q]!);
        }
      } else if (gap > 0) {
        e.x.push(g.vx[q]!);
        e.y.push(g.vy[q]!);
      }
      e[end] = q;
      e.metres = lengthMetres(e.x, e.y);
      stats.moved++;
    }
  }
  return stats;
}

function lengthUnits(e: Edge): number {
  let s = 0;
  for (let i = 0; i + 1 < e.x.length; i++)
    s += Math.hypot(e.x[i + 1]! - e.x[i]!, e.y[i + 1]! - e.y[i]!);
  return s;
}

/** Replaces edge `ei` by pieces that end at the given new vertices, which lie on it in order. */
function splitEdge(g: Graph, ei: number, stops: { s: number; vertex: number }[]): void {
  if (stops.length === 0) return;
  const e = g.edges[ei]!;
  e.live = false;
  let from = e.a;
  let travelled = 0;
  const px: number[] = [e.x[0]!];
  const py: number[] = [e.y[0]!];
  let next = 0;
  for (let i = 0; i + 1 < e.x.length; i++) {
    const len = Math.hypot(e.x[i + 1]! - e.x[i]!, e.y[i + 1]! - e.y[i]!);
    while (next < stops.length && stops[next]!.s <= travelled + len) {
      const stop = stops[next]!;
      px.push(g.vx[stop.vertex]!);
      py.push(g.vy[stop.vertex]!);
      push(g, e, from, stop.vertex, px, py);
      from = stop.vertex;
      px.length = 0;
      py.length = 0;
      px.push(g.vx[stop.vertex]!);
      py.push(g.vy[stop.vertex]!);
      next++;
    }
    travelled += len;
    px.push(e.x[i + 1]!);
    py.push(e.y[i + 1]!);
  }
  push(g, e, from, e.b, px, py);
}

function push(
  g: Graph,
  like: Edge,
  a: number,
  b: number,
  x: number[],
  y: number[],
): void {
  g.edges.push({
    ...like,
    a,
    b,
    x: [...x],
    y: [...y],
    metres: lengthMetres(x, y),
    live: true,
  });
}

/**
 * Keeps only as many edges of the given roles as the rest of the network
 * needs. They are put back shortest first, and only where there is no other
 * way between their ends no longer than `stretch` times their length plus
 * `slack` metres. Every walk that used one of them is therefore at most that
 * much longer. Returns how many were left out.
 */
export function thin(g: Graph, roles: Role[], stretch: number, slack: number): number {
  const inc = incidence(g);
  const router = new Router(g, inc);
  const order = g.edges
    .map((_, i) => i)
    .filter((i) => g.edges[i]!.live && roles.includes(g.edges[i]!.role));
  for (const i of order) g.edges[i]!.live = false;
  order.sort((p, q) => g.edges[p]!.metres - g.edges[q]!.metres);
  let left = 0;
  for (const i of order) {
    const e = g.edges[i]!;
    const cap = stretch * e.metres + slack;
    if (e.a !== e.b && router.between(e.a, e.b, cap) > cap) e.live = true;
    else left++;
  }
  return left;
}
