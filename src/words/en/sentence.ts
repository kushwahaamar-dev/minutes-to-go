import type { Format } from "../format.ts";

const minutes = (f: Format, n: number) =>
  `${f.number(n)} ${f.plural(n, { one: "minute", other: "minutes" })}`;

export const sentence = {
  /**
   * The sentence that is the controls, as one piece. {minutes} is the control for the minutes
   * with the distance beside it and {city} is the one for the city, so a language puts them where
   * its grammar wants them and may change the city's form: "à Paris", "au Havre".
   */
  template: "Within {minutes} of a toilet listed as open in {city}",
  minutesLabel: "Minutes of walking",
  cityLabel: (city: string) => `City: ${city}. Change it`,
  minutes,
  option: (f: Format, n: number, distance: string) => `${minutes(f, n)}, ${distance}`,
  citiesTitle: "Choose a city",
  /** The cities are grouped by country and the heading of each is its name. */
  countries: {
    us: "United States",
    fr: "France",
    de: "Germany",
    at: "Austria",
    it: "Italy",
    cn: "China",
    au: "Australia",
    nz: "New Zealand",
  } as Record<string, string>,
  otherCities: "Other cities",
  searchLabel: "Search the cities",
  searchHint: "City or country",
  found: (f: Format, n: number) =>
    `${f.number(n)} ${f.plural(n, { one: "city found", other: "cities found" })}`,
  noneFound: "No city of that name.",
  notHere: "Your city is not here",
};
