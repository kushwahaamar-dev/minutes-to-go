import { addDays, dayNumber } from "../hours/index.ts";
import { now } from "../hours/index.ts";
import { DAYS_AHEAD, type CityInfo } from "./state.ts";

/** UTC offset of a city's wall clock at an instant, in minutes. */
function offset(city: string, at: number): number {
  const m = now(city, at);
  const wall = dayNumber(m.date) * 1440 + m.minute;
  return wall - Math.floor(at / 60000) - dayNumber("1970-01-01") * 1440;
}

/**
 * The city a phone's time zone names: the one city the product has in that zone, or the best known
 * of several (Paris for France, Berlin for Germany, Bologna for Italy). The old names of the same
 * zones are here too, as some phones still report them.
 */
const HOME: Record<string, string> = {
  "America/New_York": "newyork",
  "US/Eastern": "newyork",
  "America/Los_Angeles": "sanfrancisco",
  "US/Pacific": "sanfrancisco",
  "Europe/Paris": "paris",
  "Europe/Berlin": "berlin",
  "Europe/Busingen": "berlin",
  "Europe/Vienna": "vienna",
  "Europe/Rome": "bologna",
  "Australia/Brisbane": "brisbane",
  "Australia/Queensland": "brisbane",
  "Pacific/Auckland": "wellington",
  NZ: "wellington",
  "Asia/Hong_Kong": "hongkong",
  Hongkong: "hongkong",
};

/** The visitor's time zone as the browser names it, or nothing when it does not say. */
export const zoneOfBrowser = (): string | undefined => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

/**
 * The city to open on when nothing else says: the city of the visitor's time zone when the site
 * has one there, else the city whose clock is nearest to theirs.
 */
export function homeCity(
  cities: CityInfo[],
  zone: string | undefined = zoneOfBrowser(),
  at = Date.now(),
): CityInfo {
  const named = zone ? cities.find((c) => c.id === HOME[zone]) : undefined;
  return named ?? closestCity(cities, zone ? zoneOffset(zone, at) : undefined, at);
}

/** UTC offset of a time zone at an instant, in minutes. Nothing when the name is not one. */
function zoneOffset(zone: string, at: number): number | undefined {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    }).formatToParts(at);
    const n = (type: string) => Number(parts.find((p) => p.type === type)!.value);
    const wall = Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"));
    return Math.round((wall - Math.floor(at / 60000) * 60000) / 60000);
  } catch {
    return undefined;
  }
}

/**
 * The city whose clock is nearest to the visitor's, among those that make a good first picture
 * (all of them when none is marked). A tie goes to the earlier one in the list.
 */
export function closestCity(
  cities: CityInfo[],
  visitorOffset = -new Date().getTimezoneOffset(),
  at = Date.now(),
): CityInfo {
  const showcase = cities.filter((c) => c.first);
  const choices = showcase.length > 0 ? showcase : cities;
  let best = choices[0]!;
  let gap = Infinity;
  for (const c of choices) {
    const d = Math.abs(offset(c.id, at) - visitorOffset);
    if (d < gap) {
      best = c;
      gap = d;
    }
  }
  return best;
}

/** Today and the days after it that can be chosen. */
export const datesFrom = (today: string): string[] =>
  Array.from({ length: DAYS_AHEAD + 1 }, (_, i) => addDays(today, i));
