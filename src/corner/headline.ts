import type { Here, Interval, Near } from "../core/types.ts";
import { runs } from "./hours.ts";

export interface Answer {
  /** Something is listed as open within the minutes at this moment, until this minute (past 1440 is the next day), or null when nothing ever shuts it. */
  open: { until: number | null } | null;
  /** The nearest one listed as open, wherever it is. */
  nearest: { toilet: number; minutes: number } | null;
  /** The whole day at this corner: when something is listed as open within the minutes. */
  spans: Interval[];
}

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
  const within = here.near.filter((n) => n.state === "open" && n.metres <= reach);
  const spans = runs(here.day, 2);
  const nearestOpen = here.near.find((n) => n.state === "open");
  const nearest = nearestOpen
    ? { toilet: nearestOpen.toilet, minutes: walkMinutes(nearestOpen.metres, pace) }
    : null;
  if (within.length === 0) return { open: null, nearest, spans };
  return { open: { until: untilOf(within, spans, minute) }, nearest, spans };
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

/** The name of a corner: its streets, or a plain "This corner". */
export function cornerTitle(
  title: string,
  at: (first: string, second: string | null) => string,
  streets: string[],
): string {
  return streets.length === 0 ? title : at(streets[0]!, streets[1] ?? null);
}
