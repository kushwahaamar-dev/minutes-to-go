import type { CityList, Hours, Moment, Season, State, Toilet } from "../core/types.ts";
import { addDays, dayNumber, weekday, yearsBefore } from "./dates.ts";
import { holidayOn } from "./holidays.ts";

/** Beyond this the page says the list is old; beyond a year nothing is lit. */
export const STALE_DAYS = 45;
export const DEAD_DAYS = 365;

/** How far ahead nextChange looks, in days. */
const LOOKAHEAD = 15;

/** What a list says about one calendar day, worked out once for all its toilets. */
interface DayFacts {
  date: string;
  /** "MM-DD" of this day and of the day before. */
  md: string;
  yesterdayMd: string;
  wd: number;
  yesterdayWd: number;
  holiday: string | null;
  /** The list is too old to light anything. */
  dead: boolean;
  /** Entries last edited before this date have gone untouched for three years. */
  touchedLimit: string;
}

export function listAgeDays(list: CityList, date: string): number {
  return dayNumber(date) - dayNumber(list.list.fetched.slice(0, 10));
}

const factsCache = new Map<string, DayFacts>();

function factsFor(list: CityList, date: string): DayFacts {
  const key = `${list.city}|${list.list.fetched}|${date}`;
  let f = factsCache.get(key);
  if (f) return f;
  const day = dayNumber(date);
  const yesterday = addDays(date, -1);
  f = {
    date,
    md: date.slice(5),
    yesterdayMd: yesterday.slice(5),
    wd: weekday(day),
    yesterdayWd: weekday(day - 1),
    holiday: holidayOn(list.city, day),
    dead: listAgeDays(list, date) > DEAD_DAYS,
    touchedLimit: yearsBefore(date, 3),
  };
  if (factsCache.size > 4000) factsCache.clear();
  factsCache.set(key, f);
  return f;
}

function inSeason(s: Season, md: string): boolean {
  const from = s.from ?? "01-01";
  const to = s.to ?? "12-31";
  return from <= to ? md >= from && md <= to : md >= from || md <= to;
}

function seasonOn(hours: Hours, md: string): Season | undefined {
  return hours.seasons.find((s) => inSeason(s, md));
}

const aroundTheClock = new WeakMap<Season, boolean>();

/** Open at every minute of every day of the week, nights running over midnight included. */
function isAroundTheClock(s: Season): boolean {
  let all = aroundTheClock.get(s);
  if (all !== undefined) return all;
  all = s.week.every((intervals, d) => {
    const spill = s.week[(d + 6) % 7]!.filter(([, to]) => to > 1440).map(
      ([, to]): [number, number] => [0, to - 1440],
    );
    let reach = 0;
    for (const [from, to] of [...intervals, ...spill].sort((a, b) => a[0] - b[0])) {
      if (from > reach) return false;
      reach = Math.max(reach, to);
    }
    return reach >= 1440;
  });
  aroundTheClock.set(s, all);
  return all;
}

/** What the weekly hours say, without holidays, for a toilet whose hours we can read. */
function weekState(hours: Hours, f: DayFacts, minute: number): State {
  const before = seasonOn(hours, f.yesterdayMd);
  if (before) {
    for (const [from, to] of before.week[f.yesterdayWd]!) {
      if (to > 1440 && minute + 1440 >= from && minute + 1440 < to) return "open";
    }
  }
  const season = seasonOn(hours, f.md);
  if (!season) return "shut";
  const today = season.week[f.wd]!;
  if (today.length === 0) return "shut";
  for (const [from, to] of today) if (minute >= from && minute < to) return "open";
  return season.outside === "shut" ? "shut" : "unsure";
}

/** A moment is judged by the holiday status of its own calendar day, even in the small hours of a night that began the day before. */
function hoursState(hours: Hours, f: DayFacts, minute: number): State {
  if (f.holiday !== null && hours.holidays !== "same") {
    if (hours.holidays === "shut") return "shut";
    const season = seasonOn(hours, f.md);
    if (!season || !isAroundTheClock(season)) return "unsure";
  }
  return weekState(hours, f, minute);
}

function stateOn(t: Toilet, f: DayFacts, minute: number): State {
  if (f.dead) return "unsure";
  if (!t.working) return "out";
  if (t.from === "osm") return "unsure";
  if (t.touched !== null && t.touched.slice(0, 10) < f.touchedLimit) return "unsure";
  if (t.access !== "public") return "unsure";
  if (t.hours.read !== "read") return "unsure";
  const result = hoursState(t.hours, f, minute);
  return result === "open" && (t.urinalOnly || t.check?.verdict === "contradicted")
    ? "unsure"
    : result;
}

/**
 * What the city's list says about this toilet at this moment. Never "open" for anything
 * but a working, public entry of a fresh list with readable hours that say so.
 */
export function state(toilet: Toilet, moment: Moment, list: CityList): State {
  return stateOn(toilet, factsFor(list, moment.date), moment.minute);
}

/** The public holiday on the city's calendar for this date. */
export function holidayName(list: CityList, date: string): string | null {
  return factsFor(list, date).holiday;
}

function endpoints(hours: Hours): number[] {
  const set = new Set<number>([0]);
  for (const s of hours.seasons) {
    for (const day of s.week) {
      for (const [from, to] of day) {
        set.add(from % 1440);
        set.add(to % 1440);
      }
    }
  }
  return [...set].sort((a, b) => a - b);
}

/**
 * Minutes after midnight of the moment's date at which the state next differs from the
 * current one (past 1440 means a later day), or null when it does not within 15 days.
 */
export function nextChange(
  toilet: Toilet,
  moment: Moment,
  list: CityList,
): number | null {
  const now = state(toilet, moment, list);
  const marks = endpoints(toilet.hours);
  for (let k = 0; k < LOOKAHEAD; k++) {
    const date = addDays(moment.date, k);
    const f = factsFor(list, date);
    for (const mark of marks) {
      const at = 1440 * k + mark;
      if (at <= moment.minute) continue;
      if (stateOn(toilet, f, mark) !== now) return at;
    }
  }
  return null;
}
