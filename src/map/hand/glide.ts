import type { Point } from "./camera.ts";

export interface Sample {
  t: number;
  x: number;
  y: number;
}

/** Milliseconds over which a speed decays to a third. */
export const TAU = 250;
/** Pixels per millisecond below which a glide has run out. */
export const STOP = 0.008;
/** Pixels per millisecond a finger must have when it lets go for the map to go on. */
export const FLING = 0.05;
const WINDOW = 100;
const FASTEST = 6;

/** The speed in pixels per millisecond at the last sample, from the samples of the last 100 ms. */
export function release(samples: readonly Sample[], now: number): Point | null {
  const last = samples[samples.length - 1];
  if (!last || now - last.t > 80) return null;
  const first = samples.find((s) => last.t - s.t <= WINDOW);
  if (!first || first === last) return null;
  const dt = last.t - first.t;
  let vx = (last.x - first.x) / dt;
  let vy = (last.y - first.y) / dt;
  const speed = Math.hypot(vx, vy);
  if (speed < FLING) return null;
  if (speed > FASTEST) {
    vx *= FASTEST / speed;
    vy *= FASTEST / speed;
  }
  return [vx, vy];
}

/** Moves `dt` milliseconds on. The distance does not depend on how the time is cut up. */
export function glide(v: Point, dt: number): { v: Point; dx: number; dy: number } | null {
  const k = Math.exp(-dt / TAU);
  const run = TAU * (1 - k);
  const next: Point = [v[0] * k, v[1] * k];
  if (Math.hypot(next[0], next[1]) < STOP) return null;
  return { v: next, dx: v[0] * run, dy: v[1] * run };
}
