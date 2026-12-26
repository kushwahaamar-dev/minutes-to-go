import type { Hours, Interval, Season, Week } from "../core/types.ts";
import { dayNumber } from "../hours/index.ts";
import { weekday } from "../hours/dates.ts";

const inSeason = (s: Season, md: string) =>
  !s.from || !s.to
    ? true
    : s.from <= s.to
      ? md >= s.from && md <= s.to
      : md >= s.from || md <= s.to;

/** The season a date falls in, or undefined when it is in none and so is a day it stays shut. */
export const seasonOn = (hours: Hours, date: string): Season | undefined =>
  hours.seasons.find((s) => inSeason(s, date.slice(5)));

/** The listed intervals of a date, or null when the date is in no season. */
export function intervalsOn(hours: Hours, date: string): Interval[] | null {
  const season = seasonOn(hours, date);
  return season ? (season.week[weekday(dayNumber(date))] ?? []) : null;
}

/** Runs of quarter hours at or above `atLeast`, as [from, to] minutes. A run to the end of the day ends at 1440. */
export function runs(values: ArrayLike<number>, atLeast: number): Interval[] {
  const out: Interval[] = [];
  let from = -1;
  for (let q = 0; q <= 96; q++) {
    const on = q < 96 && values[q]! >= atLeast;
    if (on && from < 0) from = q;
    if (!on && from >= 0) {
      out.push([from * 15, q * 15]);
      from = -1;
    }
  }
  return out;
}

const same = (a: Interval[], b: Interval[]) => JSON.stringify(a) === JSON.stringify(b);

/** Days of the week with the same hours, side by side: [first, last, hours]. */
export function dayRuns(week: Week): { from: number; to: number; hours: Interval[] }[] {
  const out: { from: number; to: number; hours: Interval[] }[] = [];
  week.forEach((hours, day) => {
    const last = out[out.length - 1];
    if (last && same(last.hours, hours)) last.to = day;
    else out.push({ from: day, to: day, hours });
  });
  return out;
}
