import type { Format } from "../format.ts";

const minutes = (f: Format, n: number) =>
  `${f.number(n)} ${f.plural(n, { one: "Minute", other: "Minuten" })}`;

export const sentence = {
  template:
    "Bis zu {minutes} zu Fuß von einer Toilette, die laut Liste geöffnet ist, in {city}",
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
  searchLabel: "Städte suchen",
  searchHint: "Stadt oder Land",
  found: (f: Format, n: number) =>
    `${f.number(n)} ${f.plural(n, { one: "Stadt gefunden", other: "Städte gefunden" })}`,
  noneFound: "Keine Stadt mit diesem Namen.",
  notHere: "Ihre Stadt fehlt",
};
