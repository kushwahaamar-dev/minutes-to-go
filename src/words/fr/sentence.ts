import type { Format } from "../format.ts";

const minutes = (f: Format, n: number) =>
  `${f.number(n)} ${f.plural(n, { one: "minute", other: "minutes" })}`;

export const sentence = {
  template: "À moins de {minutes} à pied de toilettes indiquées comme ouvertes {city}",
  minutesLabel: "Minutes de marche",
  cityLabel: (city: string) => `Ville : ${city}. La changer`,
  minutes,
  option: (f: Format, n: number, distance: string) => `${minutes(f, n)}, ${distance}`,
  citiesTitle: "Choisir une ville",
  countries: {
    us: "États-Unis",
    fr: "France",
    de: "Allemagne",
    at: "Autriche",
    it: "Italie",
    cn: "Chine",
    au: "Australie",
    nz: "Nouvelle-Zélande",
  },
  otherCities: "Autres villes",
  searchLabel: "Chercher une ville",
  searchHint: "Ville ou pays",
  found: (f: Format, n: number) =>
    `${f.number(n)} ${f.plural(n, { one: "ville trouvée", other: "villes trouvées" })}`,
  noneFound: "Aucune ville de ce nom.",
  notHere: "Votre ville n’y figure pas",
};
