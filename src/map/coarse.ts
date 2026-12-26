import type { Coarse } from "../city/index.ts";
import type { Network } from "../core/types.ts";

const MAIN = 1;

/**
 * The rough city as a network with no toilets: its big roads as lines that start and end at
 * joints of their own. Nothing can be lit on it, so it draws as the quiet part of the map,
 * and the whole city later takes its place on the same card.
 */
export function coarseNetwork({ roads }: Coarse): Network {
  const n = roads.first.length - 1;
  const jx = new Int32Array(2 * n);
  const jy = new Int32Array(2 * n);
  const a = new Uint32Array(n);
  const b = new Uint32Array(n);
  const metres = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const from = roads.first[i]!;
    const to = roads.first[i + 1]! - 1;
    a[i] = 2 * i;
    b[i] = 2 * i + 1;
    jx[2 * i] = roads.x[from]!;
    jy[2 * i] = roads.y[from]!;
    jx[2 * i + 1] = roads.x[to]!;
    jy[2 * i + 1] = roads.y[to]!;
    for (let k = from + 1; k <= to; k++)
      metres[i]! += Math.hypot(
        roads.x[k]! - roads.x[k - 1]!,
        roads.y[k]! - roads.y[k - 1]!,
      );
  }
  return {
    joints: { x: jx, y: jy },
    lines: {
      a,
      b,
      metres,
      kind: new Uint8Array(n).fill(MAIN),
      name: new Uint16Array(n),
      first: roads.first,
      x: roads.x,
      y: roads.y,
    },
    toilets: [],
    joint: new Int32Array(0),
    spur: new Float32Array(0),
  };
}
