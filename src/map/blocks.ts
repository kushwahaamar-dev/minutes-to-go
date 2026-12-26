import { LINE_KINDS, type Network } from "../core/types.ts";

/** Streets whose name is written on the map; paths and steps have names too, but nobody looks for them. */
const NAMED = new Set<number>(
  (["street", "main", "square", "bridge"] as const).map((k) => LINE_KINDS.indexOf(k)),
);

/** Bigger streets are named first. */
const WEIGHT: Record<string, number> = { main: 3, bridge: 2, street: 2, square: 1 };

/** Cells of the grid that finds the blocks of a view, in world units: about 800 m. */
export const CELL = 2 ** 15;

/**
 * The stretches of street between two corners, with their name. Two pieces of a line with the
 * same name that meet where nothing else does (a bend, the place a toilet is joined) are one block.
 */
export interface Blocks {
  count: number;
  /** Into the city's list of names. */
  name: Uint16Array;
  kind: Uint8Array;
  /** Block i runs through points first[i] .. first[i + 1] - 1, in world units. */
  first: Uint32Array;
  x: Int32Array;
  y: Int32Array;
  /** Along the drawn line, in world units. */
  length: Float64Array;
  /** Most important first: this is the position of each block in that order. */
  rank: Uint32Array;
  /** Block numbers by cell, `cell(x, y)` for the key. */
  cells: Map<number, number[]>;
}

export const cell = (cx: number, cy: number) => cx * 65536 + cy;

/** How many lines, blocks or points are worked on between two chances for the page to do something else. */
const SLICE = 12000;

/** The same, drained at once: for tests and for the build of a small city. */
export function buildBlocks(network: Network): Blocks {
  const steps = blocksIn(network);
  for (;;) {
    const next = steps.next();
    if (next.done) return next.value;
  }
}

/** Builds the blocks in slices: each step is a few milliseconds of work, and the last one holds the result. */
export function* blocksIn(network: Network): Generator<void, Blocks> {
  const { lines, joints } = network;
  const lineCount = lines.a.length;
  const jointCount = joints.x.length;
  const touching = new Uint8Array(jointCount);
  const first = new Int32Array(jointCount).fill(-1);
  const second = new Int32Array(jointCount).fill(-1);
  for (let l = 0; l < lineCount; l++) {
    if (l % SLICE === 0) yield;
    for (const j of [lines.a[l]!, lines.b[l]!]) {
      if (touching[j] < 255) touching[j]++;
      if (first[j] < 0) first[j] = l;
      else if (second[j] < 0) second[j] = l;
    }
  }
  const eligible = (l: number) => lines.name[l] !== 0 && NAMED.has(lines.kind[l]!);
  const visited = new Uint8Array(lineCount);

  /** The line that goes on from `line` through `joint`, when nothing else meets there. */
  const onward = (line: number, joint: number): number => {
    if (touching[joint] !== 2) return -1;
    const other = first[joint] === line ? second[joint]! : first[joint]!;
    if (other < 0 || other === line || visited[other]) return -1;
    if (!eligible(other) || lines.name[other] !== lines.name[line]) return -1;
    return other;
  };
  const far = (line: number, joint: number) =>
    lines.a[line] === joint ? lines.b[line]! : lines.a[line]!;

  const chains: { line: number; forward: boolean }[][] = [];
  for (let l = 0; l < lineCount; l++) {
    if (l % SLICE === 0) yield;
    if (visited[l] || !eligible(l)) continue;
    visited[l] = 1;
    const chain = [{ line: l, forward: true }];
    for (let end = lines.b[l]!, cur = l; ;) {
      const next = onward(cur, end);
      if (next < 0) break;
      visited[next] = 1;
      const forward = lines.a[next] === end;
      chain.push({ line: next, forward });
      end = far(next, end);
      cur = next;
    }
    for (let start = lines.a[l]!, cur = l; ;) {
      const next = onward(cur, start);
      if (next < 0) break;
      visited[next] = 1;
      // walking backwards: the line is entered at its b end when it ends where we stand
      const forward = lines.b[next] === start;
      chain.unshift({ line: next, forward });
      start = far(next, start);
      cur = next;
    }
    chains.push(chain);
  }

  const count = chains.length;
  const name = new Uint16Array(count);
  const kind = new Uint8Array(count);
  const starts = new Uint32Array(count + 1);
  let points = 0;
  for (const chain of chains) {
    points += 1;
    for (const { line } of chain)
      points += lines.first[line + 1]! - lines.first[line]! - 1;
  }
  const x = new Int32Array(points);
  const y = new Int32Array(points);
  const length = new Float64Array(count);
  let at = 0;
  for (let b = 0; b < count; b++) {
    if (b % (SLICE / 4) === 0) yield;
    const chain = chains[b]!;
    starts[b] = at;
    const head = chain[0]!.line;
    name[b] = lines.name[head]!;
    let heaviest = lines.kind[head]!;
    let drawn = 0;
    for (let i = 0; i < chain.length; i++) {
      const { line, forward } = chain[i]!;
      if (WEIGHT[LINE_KINDS[lines.kind[line]!]!]! > WEIGHT[LINE_KINDS[heaviest]!]!)
        heaviest = lines.kind[line]!;
      const lo = lines.first[line]!;
      const hi = lines.first[line + 1]!;
      for (let k = i > 0 ? 1 : 0; k < hi - lo; k++) {
        const p = forward ? lo + k : hi - 1 - k;
        x[at] = lines.x[p]!;
        y[at] = lines.y[p]!;
        if (at > starts[b]!)
          drawn += Math.hypot(x[at]! - x[at - 1]!, y[at]! - y[at - 1]!);
        at++;
      }
    }
    kind[b] = heaviest;
    length[b] = drawn;
  }
  starts[count] = at;

  const order = Array.from({ length: count }, (_, b) => b).sort(
    (p, q) =>
      WEIGHT[LINE_KINDS[kind[q]!]!]! - WEIGHT[LINE_KINDS[kind[p]!]!]! ||
      length[q]! - length[p]! ||
      p - q,
  );
  const rank = new Uint32Array(count);
  order.forEach((b, i) => (rank[b] = i));

  const cells = new Map<number, number[]>();
  for (let b = 0; b < count; b++) {
    if (b % SLICE === 0) yield;
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (let k = starts[b]!; k < starts[b + 1]!; k++) {
      x0 = Math.min(x0, x[k]!);
      x1 = Math.max(x1, x[k]!);
      y0 = Math.min(y0, y[k]!);
      y1 = Math.max(y1, y[k]!);
    }
    for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++)
      for (let cy = Math.floor(y0 / CELL); cy <= Math.floor(y1 / CELL); cy++) {
        const key = cell(cx, cy);
        const list = cells.get(key);
        if (list) list.push(b);
        else cells.set(key, [b]);
      }
  }
  return { count, name, kind, first: starts, x, y, length, rank, cells };
}
