import type { CityList } from "../core/types.ts";
import { dayNumber } from "./dates.ts";

/** Beyond this the page says the list is old; beyond a year nothing is lit. */
export const STALE_DAYS = 45;
export const DEAD_DAYS = 365;

/** How many days old the city's list is on a date. */
export function listAgeDays(list: CityList, date: string): number {
  return dayNumber(date) - dayNumber(list.list.fetched.slice(0, 10));
}
