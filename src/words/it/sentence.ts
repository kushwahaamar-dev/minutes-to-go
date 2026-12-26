import type { Format } from "../format.ts";

const minutes = (f: Format, n: number) =>
  `${f.number(n)} ${f.plural(n, { one: "minuto", other: "minuti" })}`;

export const sentence = {
  template: "Entro {minutes} a piedi da un bagno indicato come aperto {city}",
  minutesLabel: "Minuti a piedi",
  cityLabel: (city: string) => `Città: ${city}. Cambia`,
  minutes,
  option: (f: Format, n: number, distance: string) => `${minutes(f, n)}, ${distance}`,
  citiesTitle: "Scegli una città",
  countries: {
    us: "Stati Uniti",
    fr: "Francia",
    de: "Germania",
    at: "Austria",
    it: "Italia",
    cn: "Cina",
    au: "Australia",
    nz: "Nuova Zelanda",
  },
  otherCities: "Altre città",
  searchLabel: "Cerca tra le città",
  searchHint: "Città o paese",
  found: (f: Format, n: number) =>
    `${f.number(n)} ${f.plural(n, { one: "città trovata", other: "città trovate" })}`,
  noneFound: "Nessuna città con questo nome.",
  notHere: "La tua città non c'è",
};
