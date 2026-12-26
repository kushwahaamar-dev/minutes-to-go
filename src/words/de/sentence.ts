import type { Format } from "../format.ts";

const minutes = (f: Format, n: number) =>
  `${f.number(n)} ${f.plural(n, { one: "Minute", other: "Minuten" })}`;

export const sentence = {
  template:
    "In {city}: höchstens {minutes} zu Fuß bis zu einer Toilette, die laut Liste geöffnet ist",
  minutesLabel: "Gehminuten",
  cityLabel: (city: string) => `Stadt: ${city}. Ändern`,
  minutes,
  option: (f: Format, n: number, distance: string) => `${minutes(f, n)}, ${distance}`,
  citiesTitle: "Stadt wählen",
  countries: {
    us: "Vereinigte Staaten",
    fr: "Frankreich",
    de: "Deutschland",
    at: "Österreich",
    it: "Italien",
    cn: "China",
    au: "Australien",
    nz: "Neuseeland",
  },
  otherCities: "Andere Städte",
  searchLabel: "Städte durchsuchen",
  searchHint: "Stadt oder Land",
  found: (f: Format, n: number) =>
    `${f.number(n)} ${f.plural(n, { one: "Stadt gefunden", other: "Städte gefunden" })}`,
  noneFound: "Keine Stadt mit diesem Namen.",
  notHere: "Fehlt eine Stadt?",
};
