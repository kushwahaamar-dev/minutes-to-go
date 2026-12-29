import {
  SUNRISE,
  SUNSET,
  type CityList,
  type Hours,
  type Interval,
  type Moment,
  type Season,
  type State,
  type Toilet,
} from "../core/types.ts";
import { DEAD_DAYS, listAgeDays } from "./age.ts";
import { addDays, dayNumber, weekday } from "./dates.ts";
import { cityRules, holidayOn } from "./holidays.ts";
import { sunTimes, type Sun } from "./sun.ts";

/** How far ahead nextChange and nextOpening look, in days. */
const LOOKAHEAD = 15;

/** Minutes either side of sunrise or sunset in which nobody can say whether it is light enough to be open. */
export const SUN_MARGIN = 30;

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
  /** Sunrise and sunset on this day and the day before; null where the city has no position or the sun does not rise. */
  sun: Sun | null;
  sunYesterday: Sun | null;
}

const factsCache = new Map<string, DayFacts>();

function factsFor(list: CityList, date: string): DayFacts {
  const key = `${list.city}|${list.list.fetched}|${date}`;
  let f = factsCache.get(key);
  if (f) return f;
  const day = dayNumber(date);
  const yesterday = addDays(date, -1);
  const rules = cityRules(list.city);
  const sunOn = (d: string) =>
    rules.at ? sunTimes(rules.at[0], rules.at[1], d, rules.zone) : null;
  f = {
    date,
    md: date.slice(5),
    yesterdayMd: yesterday.slice(5),
    wd: weekday(day),
    yesterdayWd: weekday(day - 1),
    holiday: holidayOn(list.city, day),
    dead: listAgeDays(list, date) > DEAD_DAYS,
    sun: sunOn(date),
    sunYesterday: sunOn(yesterday),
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
    const fixed = intervals.filter(([from, to]) => from >= 0 && to >= 0);
    for (const [from, to] of [...fixed, ...spill].sort((a, b) => a[0] - b[0])) {
      if (from > reach) return false;
      reach = Math.max(reach, to);
    }
    return reach >= 1440;
  });
  aroundTheClock.set(s, all);
  return all;
}

const isSun = (n: number) => n === SUNRISE || n === SUNSET;
const edgeOf = (n: number, sun: Sun) => (n === SUNRISE ? sun.rise : sun.set);

/**
 * One interval at one minute: open, unsure (close to a sunrise or sunset the list names) or
 * null. A sun edge that begins the hours opens half an hour late, one that ends them closes
 * half an hour early, and the hour around each is unsure.
 */
function intervalState(
  [a, b]: Interval,
  sun: Sun | null,
  minute: number,
): "open" | "unsure" | null {
  if (!isSun(a) && !isSun(b)) return minute >= a && minute < b ? "open" : null;
  if (!sun) return "unsure";
  const from = isSun(a) ? edgeOf(a, sun) : a;
  let to = isSun(b) ? edgeOf(b, sun) : b;
  if (to <= from) to += 1440;
  const lo = isSun(a) ? from + SUN_MARGIN : from;
  const hi = isSun(b) ? to - SUN_MARGIN : to;
  if (minute >= lo && minute < hi) return "open";
  const near = (edge: number) =>
    minute >= edge - SUN_MARGIN && minute < edge + SUN_MARGIN;
  return (isSun(a) && near(from)) || (isSun(b) && near(to)) ? "unsure" : null;
}

/** The best any interval of the list says: open, else unsure, else nothing. */
function bestOf(
  intervals: Interval[],
  sun: Sun | null,
  minute: number,
  spill: boolean,
): "open" | "unsure" | null {
  let best: "open" | "unsure" | null = null;
  for (const iv of intervals) {
    // Yesterday's intervals matter only where they run on past midnight.
    const r = spill
      ? iv[1] > 1440 || isSun(iv[1])
        ? intervalState(iv, sun, minute + 1440)
        : null
      : intervalState(iv, sun, minute);
    if (r === "open") return "open";
    if (r) best = r;
  }
  return best;
}

/** What the weekly hours say, without holidays, for a toilet whose hours we can read. */
function weekState(hours: Hours, f: DayFacts, minute: number): State {
  const before = seasonOn(hours, f.yesterdayMd);
  const early = before
    ? bestOf(before.week[f.yesterdayWd]!, f.sunYesterday, minute, true)
    : null;
  if (early === "open") return "open";
  const season = seasonOn(hours, f.md);
  if (!season) return early ?? "shut";
  const now = bestOf(season.week[f.wd]!, f.sun, minute, false);
  if (now === "open") return "open";
  if (now || early) return "unsure";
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

interface Ends {
  marks: number[];
  sun: boolean;
}

const endsCache = new WeakMap<Hours, Ends>();

/** The minutes of the day at which these hours may change, worked out once for each toilet. */
function endpoints(hours: Hours): Ends {
  const have = endsCache.get(hours);
  if (have) return have;
  const set = new Set<number>([0]);
  let sun = false;
  for (const s of hours.seasons) {
    for (const day of s.week) {
      for (const [from, to] of day) {
        for (const end of [from, to]) {
          if (isSun(end)) sun = true;
          else set.add(end % 1440);
        }
      }
    }
  }
  const ends = { marks: [...set].sort((a, b) => a - b), sun };
  endsCache.set(hours, ends);
  return ends;
}

/** The minutes around sunrise and sunset at which a sun-bound toilet may change. */
function sunMarks(f: DayFacts): number[] {
  if (!f.sun) return [];
  return [f.sun.rise, f.sun.set].flatMap((e) => [e - SUN_MARGIN, e, e + SUN_MARGIN]);
}

/** The first minute after the moment at which the state is one that is wanted. */
function firstTime(
  toilet: Toilet,
  moment: Moment,
  list: CityList,
  within: number,
  wanted: (s: State) => boolean,
): number | null {
  const last = moment.minute + within;
  const { marks, sun } = endpoints(toilet.hours);
  for (let k = 0; k < LOOKAHEAD; k++) {
    const date = addDays(moment.date, k);
    const f = factsFor(list, date);
    const all = sun ? [...marks, ...sunMarks(f)].sort((a, b) => a - b) : marks;
    for (const mark of all) {
      const at = 1440 * k + mark;
      if (at <= moment.minute) continue;
      if (at > last) return null;
      if (wanted(stateOn(toilet, f, mark))) return at;
    }
  }
  return null;
}

/**
 * Minutes after midnight of the moment's date at which the state next differs from the
 * current one (past 1440 means a later day), or null when it does not within these minutes,
 * 15 days unless told otherwise. What comes then may be any other state: after "shut" that is
 * not always "open", see nextOpening.
 */
export function nextChange(
  toilet: Toilet,
  moment: Moment,
  list: CityList,
  within = LOOKAHEAD * 1440,
): number | null {
  const now = state(toilet, moment, list);
  return firstTime(toilet, moment, list, within, (s) => s !== now);
}

/** The same count of minutes to when a toilet that is shut is next listed as open, or null when that is not within 15 days. */
export const nextOpening = (
  toilet: Toilet,
  moment: Moment,
  list: CityList,
): number | null =>
  firstTime(toilet, moment, list, LOOKAHEAD * 1440, (s) => s === "open");
