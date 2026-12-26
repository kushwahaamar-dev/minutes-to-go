import type { Here, Interval, Near } from "../core/types.ts";
import { runs } from "./hours.ts";

export interface Answer {
  /**
   * Something is listed as open within the minutes and still is on arrival: until this minute
   * (past 1440 is the next day), or null when nothing ever shuts it. `leaveBy` is the last
   * minute to set out, when that is near.
   */
  open: { until: number | null; leaveBy: number | null } | null;
  /** Something is listed as open within the minutes now, and no longer when you get there. */
  late: boolean;
  /** The nearest one listed as open that can be reached in time, wherever it is. */
  nearest: { toilet: number; minutes: number } | null;
  /** The whole day at this corner: when something is listed as open within the minutes. */
  spans: Interval[];
}

/** How soon the last minute to set out has to be before the page speaks of it. */
const SOON = 30;

/** Minutes of walking to cover this many metres, rounded up so that "within 10" is never 10.4. */
export const walkMinutes = (metres: number, pace: number) =>
  Math.max(1, Math.ceil(metres / (pace * 60) - 1e-9));

/**
 * The corner's answer to the question of the page at the moment it was asked: until when
 * something is listed as open within the minutes, or how far the nearest is.
 */
export function answer(
  here: Here,
  minutes: number,
  pace: number,
  minute: number,
): Answer {
  const reach = minutes * 60 * pace;
  const open = here.near.filter((n) => n.state === "open");
  const within = open.filter((n) => !n.late && n.metres <= reach);
  const late = within.length === 0 && open.some((n) => n.late && n.metres <= reach);
  const spans = runs(here.day, 2);
  const nearestOpen = open.find((n) => !n.late);
  const nearest = nearestOpen
    ? { toilet: nearestOpen.toilet, minutes: walkMinutes(nearestOpen.metres, pace) }
    : null;
  if (within.length === 0) return { open: null, late, nearest, spans };
  const last = Math.max(
    ...within.map((n) =>
      n.until === null ? Infinity : n.until - walkMinutes(n.metres, pace),
    ),
  );
  const leaveBy = last - minute <= SOON ? last : null;
  return {
    open: { until: untilOf(within, spans, minute), leaveBy },
    late,
    nearest,
    spans,
  };
}

function untilOf(within: Near[], spans: Interval[], minute: number): number | null {
  if (within.some((n) => n.until === null)) return null;
  const untils = within.map((n) => n.until!);
  const run = spans.find(([from, to]) => from <= minute && minute < to);
  if (run && run[1] < 1440) {
    // The day's grid is in quarter hours: an exact closing time inside the last quarter is better.
    const exact = untils.filter((u) => u > run[1] - 15 && u <= run[1]);
    return exact.length > 0 ? Math.max(...exact) : run[1];
  }
  return Math.max(...untils);
}
