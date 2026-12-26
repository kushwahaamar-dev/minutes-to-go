/**
 * Does folding pavements into streets change how far anyone walks? Picks
 * random places along the original ways, and for pairs of them up to 1.1 km
 * apart compares the walk in the file's network with the walk in the network
 * with nothing folded.
 */
import type { Streets } from "../../src/core/types.ts";
import { SegmentGrid, toSegment } from "./geo.ts";
import { incidence, Router, type Edge, type Graph } from "./graph.ts";
import type { Kind } from "./rules.ts";
import { KINDS } from "./finish.ts";

export function graphOfStreets(s: Pick<Streets, "joints" | "lines">): Graph {
  const g: Graph = { vx: Array.from(s.joints.x), vy: Array.from(s.joints.y), edges: [] };
  const L = s.lines;
  for (let i = 0; i < L.a.length; i++) {
    const lo = L.first[i]!;
    const hi = L.first[i + 1]!;
    const kind: Kind = KINDS[L.kind[i]!]!;
    g.edges.push({
      a: L.a[i]!,
      b: L.b[i]!,
      x: Array.from(L.x.subarray(lo, hi)),
      y: Array.from(L.y.subarray(lo, hi)),
      kind,
      role: kind === "square" ? "square" : "road",
      layer: 0,
      name: "",
      metres: L.metres[i]!,
      live: true,
    });
  }
  return g;
}

const walkable = (e: Edge): boolean =>
  e.live && e.role !== "sidewalk" && e.role !== "crossing" && e.role !== "square";

interface Snap {
  edge: number;
  /** Metres from the place to the edge's first joint along the edge, and to its second. */
  toA: number;
  toB: number;
  off: number;
}

export class Index {
  private grid: SegmentGrid;
  private segs: [number, number][] = [];
  private g: Graph;
  readonly router: Router;
  private cum: Map<number, number[]> = new Map();

  constructor(g: Graph, eligible: (e: Edge) => boolean, cell: number) {
    this.g = g;
    this.grid = new SegmentGrid(cell);
    g.edges.forEach((e, i) => {
      if (!eligible(e)) return;
      for (let s = 0; s + 1 < e.x.length; s++) {
        this.grid.add(this.segs.length, e.x[s]!, e.y[s]!, e.x[s + 1]!, e.y[s + 1]!);
        this.segs.push([i, s]);
      }
    });
    this.router = new Router(g, incidence(g));
  }

  private along(ei: number): number[] {
    let c = this.cum.get(ei);
    if (!c) {
      const e = this.g.edges[ei]!;
      c = [0];
      for (let i = 0; i + 1 < e.x.length; i++)
        c.push(c[i]! + Math.hypot(e.x[i + 1]! - e.x[i]!, e.y[i + 1]! - e.y[i]!));
      this.cum.set(ei, c);
    }
    return c;
  }

  snap(px: number, py: number, reach: number, mpu: number): Snap | null {
    let best: { ei: number; s: number; t: number; d: number } | null = null;
    for (const id of this.grid.near(px - reach, py - reach, px + reach, py + reach)) {
      const [ei, s] = this.segs[id]!;
      const e = this.g.edges[ei]!;
      const { d, t } = toSegment(px, py, e.x[s]!, e.y[s]!, e.x[s + 1]!, e.y[s + 1]!);
      if (d <= reach && (best === null || d < best.d)) best = { ei, s, t, d };
    }
    if (!best) return null;
    const e = this.g.edges[best.ei]!;
    const c = this.along(best.ei);
    const here = c[best.s]! + best.t * (c[best.s + 1]! - c[best.s]!);
    const total = c[c.length - 1]! || 1;
    return {
      edge: best.ei,
      toA: (here / total) * e.metres,
      toB: ((total - here) / total) * e.metres,
      off: best.d * mpu,
    };
  }

  walk(p: Snap, q: Snap, cap: number): number {
    const e1 = this.g.edges[p.edge]!;
    const e2 = this.g.edges[q.edge]!;
    let best = Infinity;
    if (p.edge === q.edge) best = Math.abs(p.toA - q.toA);
    for (const [vp, dp] of [
      [e1.a, p.toA],
      [e1.b, p.toB],
    ] as const) {
      const reach = this.router.from(vp, cap);
      for (const [vq, dq] of [
        [e2.a, q.toA],
        [e2.b, q.toB],
      ] as const) {
        const d = reach.get(vq);
        if (d !== undefined) best = Math.min(best, dp + d + dq);
      }
    }
    return best + p.off + q.off;
  }
}

export interface Proof {
  pairs: number;
  skipped: number;
  /** Pairs reachable in one network and not in the other. */
  split: number;
  /** Percent difference: how much longer (positive) or shorter the walk is in the file. */
  medianAbs: number;
  p95Abs: number;
  max: number;
  min: number;
  worst: {
    metresFull: number;
    metresFile: number;
    percent: number;
    from: [number, number];
    to: [number, number];
  }[];
}

function rng(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function prove(
  full: Graph,
  file: Streets,
  mpu: number,
  count = 1000,
  seed = 7,
): Proof {
  const cell = 200 / mpu;
  const original = new Index(full, walkable, cell);
  const shipped = new Index(graphOfStreets(file), (e) => e.kind !== "square", cell);
  const next = rng(seed);

  // places along the original ways
  const anchors: [number, number][] = [];
  full.edges.forEach((e) => {
    if (!walkable(e)) return;
    for (let i = 0; i < e.x.length; i++)
      if (next() < 0.1) anchors.push([e.x[i]!, e.y[i]!]);
  });
  const places = new SegmentGrid(1100 / mpu);
  anchors.forEach(([x, y], i) => places.add(i, x, y, x, y));

  const diffs: Proof["worst"] = [];
  let skipped = 0;
  let split = 0;
  const maxApart = 1100 / mpu;
  let tries = 0;
  while (diffs.length + split < count && tries++ < count * 20) {
    const [px, py] = anchors[Math.floor(next() * anchors.length)]!;
    const near = places
      .near(px - maxApart, py - maxApart, px + maxApart, py + maxApart)
      .filter((i) => {
        const d = Math.hypot(anchors[i]![0] - px, anchors[i]![1] - py) * mpu;
        return d >= 150 && d <= 1100;
      });
    if (near.length === 0) continue;
    const [qx, qy] = anchors[near[Math.floor(next() * near.length)]!]!;
    const reach = 6 / mpu;
    const f1 = original.snap(px, py, reach, mpu);
    const f2 = original.snap(qx, qy, reach, mpu);
    const s1 = shipped.snap(px, py, reach, mpu);
    const s2 = shipped.snap(qx, qy, reach, mpu);
    if (!f1 || !f2 || !s1 || !s2) {
      skipped++;
      continue;
    }
    const cap = 4000;
    const dFull = original.walk(f1, f2, cap);
    const dFile = shipped.walk(s1, s2, cap);
    if (!Number.isFinite(dFull) && !Number.isFinite(dFile)) {
      skipped++;
      continue;
    }
    if (!Number.isFinite(dFull) || !Number.isFinite(dFile)) {
      split++;
      continue;
    }
    const lonlat = (x: number, y: number): [number, number] => {
      const lon = (x / 2 ** 30) * 360 - 180;
      const lat =
        (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** 30))) * 180) / Math.PI;
      return [lon, lat];
    };
    diffs.push({
      metresFull: dFull,
      metresFile: dFile,
      percent: ((dFile - dFull) / dFull) * 100,
      from: lonlat(px, py),
      to: lonlat(qx, qy),
    });
  }
  const abs = diffs.map((d) => Math.abs(d.percent)).sort((a, b) => a - b);
  const at = (q: number) =>
    abs[Math.min(abs.length - 1, Math.floor(q * abs.length))] ?? 0;
  const signed = diffs.map((d) => d.percent);
  return {
    pairs: diffs.length,
    skipped,
    split,
    medianAbs: at(0.5),
    p95Abs: at(0.95),
    max: Math.max(...signed),
    min: Math.min(...signed),
    worst: [...diffs]
      .sort((a, b) => Math.abs(b.percent) - Math.abs(a.percent))
      .slice(0, 8),
  };
}
