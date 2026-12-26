import type { Format } from "../format.ts";

const minutes = (f: Format, n: number) =>
  `${f.number(n)} ${f.plural(n, { one: "minuto", other: "minutos" })}`;

export const sentence = {
  template: "En {city}, a menos de {minutes} a pie de un baño que figura como abierto",
  minutesLabel: "Minutos a pie",
  cityLabel: (city: string) => `Ciudad: ${city}. Cambiarla`,
  minutes,
  option: (f: Format, n: number, distance: string) => `${minutes(f, n)}, ${distance}`,
  citiesTitle: "Elegir una ciudad",
  countries: {
    us: "Estados Unidos",
    fr: "Francia",
    de: "Alemania",
    at: "Austria",
    it: "Italia",
    cn: "China",
    au: "Australia",
    nz: "Nueva Zelanda",
  },
  otherCities: "Otras ciudades",
  searchLabel: "Buscar una ciudad",
  searchHint: "Ciudad o país",
  found: (f: Format, n: number) =>
    `${f.number(n)} ${f.plural(n, { one: "ciudad encontrada", other: "ciudades encontradas" })}`,
  noneFound: "Ninguna ciudad con ese nombre.",
  notHere: "Tu ciudad no está",
};
