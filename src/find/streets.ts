import { WORLD, type Spot, type Streets } from "../core/types.ts";
import { finish } from "./steps.ts";

/** About 3 km: the same street name this far apart is two stretches worth telling apart. */
const CELL = Math.round(WORLD / 13000);

/**
 * One place to search for each stretch of each named street. The city file keeps the longest
 * few thousand, which leaves out streets people look for ("W 72 St"), so every name is
 * taken from the streets themselves. Done in steps, so that it can wait for a free moment.
 */
export function* streetSpotsSteps(streets: Streets): Generator<void, Spot[]> {
  const { lines, names } = streets;
  const { first, x, y, name } = lines;
  const count = name.length;

  // Lines grouped by name, in one pass.
  const start = new Uint32Array(names.length + 1);
  for (let i = 0; i < count; i++) start[name[i]! + 1]!++;
  for (let n = 0; n < names.length; n++) start[n + 1]! += start[n]!;
  const fill = start.slice(0, names.length);
  const grouped = new Uint32Array(count);
  for (let i = 0; i < count; i++) grouped[fill[name[i]!]!++] = i;

  const out: Spot[] = [];
  const midX = (i: number) => (x[first[i]!]! + x[first[i + 1]! - 1]!) / 2;
  const midY = (i: number) => (y[first[i]!]! + y[first[i + 1]! - 1]!) / 2;
  for (let n = 1; n < names.length; n++) {
    if (n % 1500 === 0) yield;
    const from = start[n]!;
    const to = start[n + 1]!;
    if (from === to) continue;
    // The stretches of this name, by cell; in each, the line nearest the middle of its stretch.
    const sums = new Map<number, [number, number, number]>();
    for (let k = from; k < to; k++) {
      const i = grouped[k]!;
      const px = midX(i);
      const py = midY(i);
      const key = Math.floor(px / CELL) * 16384 + Math.floor(py / CELL);
      const sum = sums.get(key);
      if (sum) {
        sum[0] += px;
        sum[1] += py;
        sum[2]++;
      } else sums.set(key, [px, py, 1]);
    }
    const best = new Map<number, { gap: number; i: number }>();
    for (let k = from; k < to; k++) {
      const i = grouped[k]!;
      const px = midX(i);
      const py = midY(i);
      const key = Math.floor(px / CELL) * 16384 + Math.floor(py / CELL);
      const [sx, sy, c] = sums.get(key)!;
      const gap = (px - sx / c) ** 2 + (py - sy / c) ** 2;
      const kept = best.get(key);
      if (!kept || gap < kept.gap) best.set(key, { gap, i });
    }
    for (const { i } of best.values())
      out.push({
        text: names[n]!,
        area: null,
        kind: "street",
        x: Math.round(midX(i)),
        y: Math.round(midY(i)),
      });
  }
  return out;
}

/** All of it at once. */
export const streetSpots = (streets: Streets): Spot[] =>
  finish(streetSpotsSteps(streets));
