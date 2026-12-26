import { readFileSync } from "node:fs";

/** One entry of `cities.json`. */
export interface CityEntry {
  name: string;
  slug: string;
  bbox: [number, number, number, number];
  /** Why the city is not published. Present means switched off; take the line out to switch it on. */
  off?: string;
}

const FILE = new URL("./cities.json", import.meta.url);

/** Every city that has an entry, switched off or not. */
export const allCities = (): Record<string, CityEntry> =>
  JSON.parse(readFileSync(FILE, "utf8"));

/** The cities the site publishes: what the build, the nightly job and the numbers go by. */
export function publishedCities(): Record<string, CityEntry> {
  return Object.fromEntries(Object.entries(allCities()).filter(([, c]) => !c.off));
}
