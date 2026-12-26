import type { Kind, Role } from "./rules.ts";

/** Positions are world units as floats, lengths are metres. */
export interface Edge {
  a: number;
  b: number;
  x: number[];
  y: number[];
  kind: Kind;
  role: Role;
  layer: number;
  name: string;
  metres: number;
  live: boolean;
}

export interface Graph {
  vx: number[];
  vy: number[];
  edges: Edge[];
}

export function cloneGraph(g: Graph): Graph {
  return {
    vx: [...g.vx],
    vy: [...g.vy],
    edges: g.edges.map((e) => ({ ...e, x: [...e.x], y: [...e.y] })),
  };
}

/** Per vertex, the live edges that end there. A loop is listed twice. */
export function incidence(g: Graph): number[][] {
  const inc: number[][] = Array.from({ length: g.vx.length }, () => []);
  g.edges.forEach((e, i) => {
    if (!e.live) return;
    inc[e.a]!.push(i);
    inc[e.b]!.push(i);
  });
  return inc;
}

/** Shortest walks along live edges, never longer than a cap. */
export class Router {
  private dist: Float64Array;
  private seen: Int32Array;
  private stamp = 0;
  private heap: number[] = [];
  private g: Graph;
  private inc: number[][];

  constructor(g: Graph, inc: number[][]) {
    this.g = g;
    this.inc = inc;
    this.dist = new Float64Array(g.vx.length);
    this.seen = new Int32Array(g.vx.length);
  }

  /** Distance in metres from `from` to `to` without using `skip`, or Infinity when it is more than `cap`. */
  between(from: number, to: number, cap: number, skip = -1): number {
    if (from === to) return 0;
    const found = this.from(from, cap, skip, to);
    return found.get(to) ?? Infinity;
  }

  /** Every vertex within `cap` metres of `from`, with its distance. Stops early at `target`. */
  from(from: number, cap: number, skip = -1, target = -1): Map<number, number> {
    const { g, inc, dist, seen } = this;
    const stamp = ++this.stamp;
    const out = new Map<number, number>();
    const heap = this.heap;
    heap.length = 0;
    const push = (d: number, v: number) => {
      heap.push(d, v);
      let i = heap.length / 2 - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[2 * p]! <= heap[2 * i]!) break;
        for (const o of [0, 1])
          [heap[2 * p + o], heap[2 * i + o]] = [heap[2 * i + o]!, heap[2 * p + o]!];
        i = p;
      }
    };
    const pop = (): [number, number] => {
      const d = heap[0]!;
      const v = heap[1]!;
      const lastV = heap.pop()!;
      const lastD = heap.pop()!;
      const n = heap.length / 2;
      if (n > 0) {
        heap[0] = lastD;
        heap[1] = lastV;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1;
          const r = l + 1;
          let m = i;
          if (l < n && heap[2 * l]! < heap[2 * m]!) m = l;
          if (r < n && heap[2 * r]! < heap[2 * m]!) m = r;
          if (m === i) break;
          for (const o of [0, 1])
            [heap[2 * m + o], heap[2 * i + o]] = [heap[2 * i + o]!, heap[2 * m + o]!];
          i = m;
        }
      }
      return [d, v];
    };
    dist[from] = 0;
    seen[from] = stamp;
    push(0, from);
    while (heap.length) {
      const [d, v] = pop();
      if (d > dist[v]!) continue;
      out.set(v, d);
      if (v === target) break;
      for (const ei of inc[v]!) {
        if (ei === skip) continue;
        const e = g.edges[ei]!;
        if (!e.live) continue;
        const w = e.a === v ? e.b : e.a;
        const nd = d + e.metres;
        if (nd > cap) continue;
        if (seen[w] !== stamp || nd < dist[w]!) {
          seen[w] = stamp;
          dist[w] = nd;
          push(nd, w);
        }
      }
    }
    return out;
  }
}
