import type { Format } from "../format.ts";
import { at } from "./time.ts";

const COMPASS = [
  "norte",
  "noreste",
  "este",
  "sureste",
  "sur",
  "suroeste",
  "oeste",
  "noroeste",
];

export const map = {
  locate: "Tu ubicación",
  wholeCity: "Toda la ciudad",
  heart: "El centro de la ciudad",
  credit: "Datos del mapa: colaboradores de OpenStreetMap",
  creditMore: "Calles, agua y parques",
  creditList: "Baños",
  creditLicence: "Licencia",
  osm: "Colaboradores de OpenStreetMap, Open Database Licence",
  nothing: (time: string) => `Aquí no figura como abierto ningún baño ${at(time)}.`,
  none: (f: Format, nearest: string, metres: number, octant: number) =>
    `Ninguno en esta vista. El más cercano es ${nearest}, a ${f.distance(metres)} al ${COMPASS[octant]}.`,
  showNearest: "Mostrarlo",
  showAll: (f: Format, count: number) => `Mostrar los ${f.count(count)}`,
  region: "Mapa de la ciudad",
  canvas:
    "El mapa. Las teclas de flecha lo mueven; más y menos acercan y alejan; Intro elige la calle del centro, que marca una pequeña cruz.",
  still:
    "Este navegador no puede dibujar el mapa en movimiento, así que la imagen se queda quieta y sigue la hora.",
};
