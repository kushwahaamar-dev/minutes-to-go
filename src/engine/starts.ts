import type { Network } from "../core/types.ts";
import { STEPS } from "./graph.ts";

/** A piece of the streets shorter than this, all of it, is an island: nobody gets anywhere from it. */
export const ISLAND_METRES = 3000;

/**
 * Which joints a walk may begin at: those on streets that are joined to at least a few kilometres
 * of others, or to the most there are. A corner on a street that leads nowhere (a step-free
 * pocket round a flight of steps, a path cut off by a fence) begins at the nearest one that does.
 * With `avoidSteps` the streets are the ones one can walk without a step.
 */
export function startable(
  net: Pick<Network, "joints" | "lines">,
  avoidSteps: boolean,
): Uint8Array {
  const n = net.joints.x.length;
  const { a, b, kind, metres } = net.lines;
  const parent = new Int32Array(n);
  for (let i = 0; i < n; i++) parent[i] = i;
  const find = (j: number): number => {
    while (parent[j] !== j) {
      parent[j] = parent[parent[j]!]!;
      j = parent[j]!;
    }
    return j;
  };
  for (let i = 0; i < a.length; i++) {
    if (avoidSteps && kind[i] === STEPS) continue;
    parent[find(a[i]!)] = find(b[i]!);
  }
  const length = new Float64Array(n);
  for (let i = 0; i < a.length; i++) {
    if (avoidSteps && kind[i] === STEPS) continue;
    length[find(a[i]!)]! += metres[i]!;
  }
  let longest = 0;
  for (let j = 0; j < n; j++) if (length[j]! > length[longest]!) longest = j;
  const out = new Uint8Array(n);
  for (let j = 0; j < n; j++) {
    const root = find(j);
    if (length[root]! >= ISLAND_METRES || root === find(longest)) out[j] = 1;
  }
  return out;
}
