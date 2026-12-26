import type { Network } from "../core/types.ts";
import { Heap } from "./heap.ts";

/** Index of "steps" in LineKind: "street", "main", "path", "steps", "square", "bridge". */
export const STEPS = 3;

/** The streets as an adjacency list, with lengths in decimetres. */
export class Graph {
  readonly joints: number;
  readonly first: Uint32Array;
  /** Per joint: the lines that end there, from first[j] to first[j + 1]. */
  readonly line: Uint32Array;
  /** The line's length in decimetres. */
  readonly cost: Int32Array;
  readonly steps: Uint8Array;
  readonly a: Uint32Array;
  readonly b: Uint32Array;

  constructor(net: Pick<Network, "joints" | "lines">) {
    const { a, b, metres, kind } = net.lines;
    const n = net.joints.x.length;
    const first = new Uint32Array(n + 1);
    for (let i = 0; i < a.length; i++) {
      first[a[i]! + 1]!++;
      first[b[i]! + 1]!++;
    }
    for (let j = 0; j < n; j++) first[j + 1]! += first[j]!;
    const fill = first.slice(0, n);
    const line = new Uint32Array(a.length * 2);
    for (let i = 0; i < a.length; i++) {
      line[fill[a[i]!]!++] = i;
      line[fill[b[i]!]!++] = i;
    }
    this.joints = n;
    this.first = first;
    this.line = line;
    this.a = a;
    this.b = b;
    this.cost = new Int32Array(a.length);
    this.steps = new Uint8Array(a.length);
    for (let i = 0; i < a.length; i++) {
      this.cost[i] = Math.round(metres[i]! * 10);
      this.steps[i] = kind[i] === STEPS ? 1 : 0;
    }
  }
}

/** Shortest walks from one joint at a time, reusing its memory between runs. */
export class Walker {
  /** Joints reached by the last run, nearest first. */
  readonly order: Int32Array;
  reached = 0;
  private readonly seen: Uint32Array;
  private readonly dist: Int32Array;
  private readonly via: Int32Array;
  private run = 0;
  private readonly heap = new Heap(4096);

  private readonly g: Graph;

  constructor(g: Graph) {
    this.g = g;
    this.order = new Int32Array(g.joints);
    this.seen = new Uint32Array(g.joints);
    this.dist = new Int32Array(g.joints);
    this.via = new Int32Array(g.joints);
  }

  /** Decimetres from the start of the last run, for a joint it reached. */
  distance(joint: number): number {
    return this.dist[joint]!;
  }

  /** The line a reached joint was entered by, or -1 for the start. */
  entered(joint: number): number {
    return this.via[joint]!;
  }

  /**
   * Settles joints in order of distance from `from`, which is `start` decimetres from where
   * the walk began, up to `limit`. `stop` is asked after each joint and can end the run.
   */
  go(
    from: number,
    start: number,
    limit: number,
    avoidSteps: boolean,
    stop?: (joint: number, dm: number) => boolean,
  ): void {
    const { g, heap, seen, dist, via, order } = this;
    const run = ++this.run;
    heap.clear();
    this.reached = 0;
    if (start > limit) return;
    seen[from] = run;
    dist[from] = start;
    via[from] = -1;
    heap.push(start, from);
    while (heap.size > 0) {
      const key = heap.peek();
      const j = heap.pop();
      if (key > dist[j]!) continue;
      order[this.reached++] = j;
      if (stop?.(j, key)) return;
      for (let k = g.first[j]!, end = g.first[j + 1]!; k < end; k++) {
        const l = g.line[k]!;
        if (avoidSteps && g.steps[l]) continue;
        const to = g.a[l] === j ? g.b[l]! : g.a[l]!;
        const d = key + g.cost[l]!;
        if (d > limit) continue;
        if (seen[to] !== run || d < dist[to]!) {
          seen[to] = run;
          dist[to] = d;
          via[to] = l;
          heap.push(d, to);
        }
      }
    }
  }
}
