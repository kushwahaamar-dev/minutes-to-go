import { readFileSync } from "node:fs";
import type { CityList, Toilet } from "../../src/core/types.ts";
import { state } from "../../src/hours/index.ts";

export const CITIES = [
  "newyork",
  "london",
  "paris",
  "berlin",
  "vienna",
  "munich",
  "lyon",
  "hongkong",
];

export function listOf(city: string): CityList {
  return JSON.parse(
    readFileSync(new URL(`../../lists/${city}.json`, import.meta.url), "utf8"),
  ) as CityList;
}

/** The entry with this id, or the only one whose id starts with it. */
export function entry(list: CityList, prefix: string): Toilet {
  const exact = list.toilets.find((t) => t.id === prefix);
  if (exact) return exact;
  const found = list.toilets.filter((t) => t.id.startsWith(prefix));
  if (found.length !== 1) throw new Error(`${found.length} entries start with ${prefix}`);
  return found[0]!;
}

export function stateAt(list: CityList, id: string, date: string, hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  return state(entry(list, id), { date, minute: h * 60 + m }, list);
}
