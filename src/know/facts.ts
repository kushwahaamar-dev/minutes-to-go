import type { CityList, ListInfo, Toilet } from "../core/types.ts";
import { listAgeDays, state } from "../hours/index.ts";
import type { Numbers } from "../app/files.ts";

/** A city is taken only when this share of the toilets that could light a street has hours we can read. */
export const MIN_READABLE = 0.6;

/** A list with fewer toilets that can light a street than this is called short, and says so. */
export const SHORT_LIST = 50;

/** An entry of the city's own list that could light a street: working, open to anyone, more than a urinal. */
export const couldLight = (t: Toilet): boolean =>
  t.from === "list" && !t.urinalOnly && t.working && t.access === "public";

/**
 * "Hours we can read": the share of the entries that could light a street whose hours we can read.
 * Every page that gives this figure gets it from here.
 */
export function hoursWeCanRead(list: CityList): { could: number; readable: number } {
  const could = list.toilets.filter(couldLight);
  return {
    could: could.length,
    readable: could.filter((t) => t.hours.read === "read").length,
  };
}

/** Working entries, more than a urinal, whose hours as we read them cover every minute of every day. */
export function aroundTheClock(list: CityList): number {
  return list.toilets.filter(
    (t) =>
      t.from === "list" &&
      !t.urinalOnly &&
      t.working &&
      t.hours.read === "read" &&
      t.hours.seasons.length === 1 &&
      t.hours.seasons[0]!.week.every(
        (d) => d.length === 1 && d[0]![0] === 0 && d[0]![1] === 1440,
      ),
  ).length;
}

/** What the checks against a second source found for a city's list. */
export function checkCounts(list: CityList): {
  checked: number;
  confirmed: number;
  contradicted: number;
  nothing: number;
} {
  const c = { checked: 0, confirmed: 0, contradicted: 0, nothing: 0 };
  for (const t of list.toilets) {
    if (!t.check) continue;
    c.checked++;
    if (t.check.verdict === "confirmed") c.confirmed++;
    else if (t.check.verdict === "contradicted") c.contradicted++;
    else c.nothing++;
  }
  return c;
}

/** Where the entries whose hours include a moment go: shown as open, or set aside, and why. */
export interface Account {
  /** Entries, working and more than a urinal, whose hours as we read them include the moment. */
  named: number;
  /** Of those, listed as open. */
  open: number;
  /** Of the open ones, those a second source we accepted confirmed. */
  confirmed: number;
  /** A second source we checked says they are shut then, or are not what the list says. */
  contradicted: number;
  /** The list says to ask, or that they are for customers. */
  asked: number;
  /** Any other reason, such as a public holiday the list says nothing about. */
  other: number;
}

export function accountAt(list: CityList, date: string, minute: number): Account {
  const moment = { date, minute };
  const a: Account = {
    named: 0,
    open: 0,
    confirmed: 0,
    contradicted: 0,
    asked: 0,
    other: 0,
  };
  for (const t of list.toilets) {
    if (t.from !== "list" || t.urinalOnly || !t.working) continue;
    const { check: _checked, ...unchecked } = t;
    if (state({ ...unchecked, access: "public" }, moment, list) !== "open") continue;
    a.named++;
    if (state(t, moment, list) === "open") {
      a.open++;
      if (t.check?.verdict === "confirmed") a.confirmed++;
    } else if (t.check?.verdict === "contradicted") a.contradicted++;
    else if (t.access !== "public") a.asked++;
    else a.other++;
  }
  return a;
}

/** What /how says about one city, counted from its list and from docs/numbers.json. */
export interface CityFacts {
  id: string;
  name: string;
  info: ListInfo;
  /** Entries of the list that are not urinals only. */
  listed: number;
  /** Urinal-only entries: on the list, never counted. */
  urinals: number;
  /** Listed as out of order or closed. */
  out: number;
  /** Entries that could light a street: working, open to anyone, more than a urinal. The rule of 60 percent is counted on these. */
  could: number;
  /** Of those, the ones whose hours we can read: the toilets that can light a street. */
  readable: number;
  checks: { confirmed: number; contradicted: number; nothing: number };
  /** Entries a second source contradicted, of the kind library. */
  contradictedLibraries: number;
  /** Listed on the Wednesday of numbers.json at 4:00 and at 23:00. */
  openAt4: number;
  openAt23: number;
  /** Where the entries whose hours include 23:00 on that day went. */
  night: Account;
  unjoined: number;
  streetKm: number;
  streetsMade: string;
  /** Days from the day we took the list to the day the page is read. */
  ageDays: number;
}

export function cityFacts(
  id: string,
  name: string,
  list: CityList,
  numbers: Numbers,
  today: string,
): CityFacts {
  const n = numbers.cities[id];
  if (!n) throw new Error(`docs/numbers.json has no ${id}`);
  const entries = list.toilets.filter((t) => t.from === "list");
  const listed = entries.filter((t) => !t.urinalOnly);
  const working = listed.filter((t) => t.working);
  const { could, readable } = hoursWeCanRead(list);
  const checks = { confirmed: 0, contradicted: 0, nothing: 0 };
  let contradictedLibraries = 0;
  for (const t of entries) {
    if (!t.check) continue;
    if (t.check.verdict === "confirmed") checks.confirmed++;
    else if (t.check.verdict === "contradicted") {
      checks.contradicted++;
      if (t.kind === "library") contradictedLibraries++;
    } else checks.nothing++;
  }
  const wednesday = n.days.wednesday!;
  const at = (hour: number) => wednesday.find((r) => r.hour === hour)!.all.open;
  return {
    id,
    name,
    info: list.list,
    listed: listed.length,
    urinals: entries.length - listed.length,
    out: listed.length - working.length,
    could,
    readable,
    checks,
    contradictedLibraries,
    openAt4: at(4),
    openAt23: at(23),
    night: accountAt(list, numbers.days.wednesday!, 23 * 60),
    unjoined: n.unjoined,
    streetKm: n.streetKm,
    streetsMade: n.streetsMade,
    ageDays: listAgeDays(list, today),
  };
}
