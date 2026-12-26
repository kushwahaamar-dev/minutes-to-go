import type { Region } from "../../sentence/places.ts";

export const sentence = {
  /** The controls stand between these three pieces, so another language may put its words round them differently. */
  before: "Within",
  between: "of a toilet listed as open in",
  after: "",
  minutesLabel: "Minutes of walking",
  cityLabel: (city: string) => `City: ${city}. Change it`,
  minutes: (n: number) => `${n} minutes`,
  option: (n: number, distance: string) => `${n} minutes, ${distance}`,
  citiesTitle: "Choose a city",
  regions: {
    "north-america": "North America",
    europe: "Europe",
    asia: "Asia",
    oceania: "Oceania",
  } satisfies Record<Region, string>,
  otherCities: "Other cities",
  countries: {
    us: "United States",
    ca: "Canada",
    fr: "France",
    de: "Germany",
    at: "Austria",
    gb: "United Kingdom",
    cn: "China",
    au: "Australia",
    nz: "New Zealand",
  } as Record<string, string>,
  notHere: "Your city is not here",
};
