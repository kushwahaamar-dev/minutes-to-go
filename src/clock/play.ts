import type { Day } from "../core/types.ts";

/** A whole day takes this long, however it is shared out between the quarter hours. */
export const DAY_MS = 12_000;

/** How much longer a quarter hour lasts for each whole peak that shuts in it. */
const SLOWER = 40;

/**
 * When each quarter hour begins, in milliseconds from midnight's quarter, so that the whole
 * day takes `DAY_MS`. A quarter hour in which many toilets shut lasts longer, so that the
 * fall can be watched. The last value is the end of the day.
 */
export function schedule(day: Day | null): Float64Array {
  const weights = new Float64Array(96).fill(1);
  const peak = day ? Math.max(...day.open) : 0;
  if (day && peak > 0)
    for (let q = 0; q < 95; q++)
      weights[q]! += (SLOWER * Math.max(0, day.open[q]! - day.open[q + 1]!)) / peak;
  const total = weights.reduce((a, b) => a + b, 0);
  const starts = new Float64Array(97);
  for (let q = 0; q < 96; q++)
    starts[q + 1] = starts[q]! + (weights[q]! / total) * DAY_MS;
  return starts;
}

/** The quarter hour that is showing `ms` after the start of quarter `from`. */
export function quarterAt(starts: Float64Array, from: number, ms: number): number {
  const t = starts[from]! + ms;
  let q = from;
  while (q < 95 && starts[q + 1]! <= t) q++;
  return q;
}

/** How long it takes to play from quarter `from` to the end of the day. */
export const remaining = (starts: Float64Array, from: number) =>
  starts[96]! - starts[from]!;

/** Reduced motion: the next whole hour, one hour at a time, ending at 23:00. */
export const nextHour = (minute: number) => (Math.floor(minute / 60) + 1) * 60;
