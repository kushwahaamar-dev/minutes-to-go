export type Region = "north-america" | "europe" | "asia" | "oceania";

/** Where each city is, by its id. A city that is not here is listed last, without a country. */
export const PLACES: Record<string, { country: string; region: Region }> = {
  newyork: { country: "us", region: "north-america" },
  sanfrancisco: { country: "us", region: "north-america" },
  paris: { country: "fr", region: "europe" },
  lyon: { country: "fr", region: "europe" },
  strasbourg: { country: "fr", region: "europe" },
  berlin: { country: "de", region: "europe" },
  munich: { country: "de", region: "europe" },
  cologne: { country: "de", region: "europe" },
  freiburg: { country: "de", region: "europe" },
  rostock: { country: "de", region: "europe" },
  bologna: { country: "it", region: "europe" },
  vienna: { country: "at", region: "europe" },
  hongkong: { country: "cn", region: "asia" },
  brisbane: { country: "au", region: "oceania" },
  wellington: { country: "nz", region: "oceania" },
};

export const REGIONS: readonly Region[] = ["north-america", "europe", "asia", "oceania"];

export interface CityChoice {
  id: string;
  name: string;
}

export interface CityGroup {
  /** Null for cities with no place in the table. */
  region: Region | null;
  cities: (CityChoice & { country: string | null })[];
}

/** Cities by region in a fixed order of regions, each region by name. */
export function grouped(cities: CityChoice[], locale: string): CityGroup[] {
  const collator = new Intl.Collator(locale);
  const out: CityGroup[] = [];
  for (const region of [...REGIONS, null]) {
    const inside = cities
      .filter((c) => (PLACES[c.id]?.region ?? null) === region)
      .map((c) => ({ ...c, country: PLACES[c.id]?.country ?? null }))
      .sort((a, b) => collator.compare(a.name, b.name));
    if (inside.length > 0) out.push({ region, cities: inside });
  }
  return out;
}
