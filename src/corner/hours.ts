import type { Hours, Interval, Season } from "../core/types.ts";
import { dayNumber } from "../hours/index.ts";
import { weekday } from "../hours/dates.ts";

const inSeason = (s: Season, md: string) =>
  !s.from || !s.to
    ? true
    : s.from <= s.to
      ? md >= s.from && md <= s.to
      : md >= s.from || md <= s.to;

/** The listed intervals of a date, or null when the date is in no season and so is a day it stays shut. */
export function intervalsOn(hours: Hours, date: string): Interval[] | null {
  const season = hours.seasons.find((s) => inSeason(s, date.slice(5)));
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
