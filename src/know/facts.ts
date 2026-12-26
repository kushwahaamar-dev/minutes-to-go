import type { CityList, ListInfo } from "../core/types.ts";
import { listAgeDays } from "../hours/index.ts";
import type { Numbers } from "../app/files.ts";

/** A city is taken only when this share of its working entries has hours we can read. */
export const MIN_READABLE = 0.6;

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
  /** Working entries, and how many of them have hours we can read. */
  working: number;
  readable: number;
  /** Working entries with no hours at all, hours in words we cannot read, or only for customers or on asking. */
  unknown: number;
  checks: { confirmed: number; contradicted: number; nothing: number };
  /** Entries a second source contradicted, of the kind library. */
  contradictedLibraries: number;
  /** Listed on the Wednesday of numbers.json at 4:00 and at 23:00. */
  openAt4: number;
  openAt23: number;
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
    working: working.length,
    readable: working.filter((t) => t.hours.read === "read").length,
    unknown: working.filter((t) => t.hours.read !== "read" || t.access !== "public")
      .length,
    checks,
    contradictedLibraries,
    openAt4: at(4),
    openAt23: at(23),
    unjoined: n.unjoined,
    streetKm: n.streetKm,
    streetsMade: n.streetsMade,
    ageDays: listAgeDays(list, today),
  };
}
