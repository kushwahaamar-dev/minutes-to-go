import { WORLD } from "../core/types.ts";

const EARTH = 40075016.686;

/** Metres in one world unit at height y. */
export function metresPerUnit(y: number): number {
  return EARTH / WORLD / Math.cosh(Math.PI * (1 - (2 * y) / WORLD));
}

/** Length on the ground of the points from..to-1 joined in order. */
export function polylineMetres(
  x: ArrayLike<number>,
  y: ArrayLike<number>,
  from = 0,
  to = x.length,
): number {
  let sum = 0;
  for (let i = from + 1; i < to; i++)
    sum +=
      Math.hypot(x[i]! - x[i - 1]!, y[i]! - y[i - 1]!) *
      metresPerUnit((y[i]! + y[i - 1]!) / 2);
  return sum;
}
