import type { Format } from "../format.ts";

const COMPASS = [
  "north",
  "north-east",
  "east",
  "south-east",
  "south",
  "south-west",
  "west",
  "north-west",
];

/** Miles where English is American English, the metric distance everywhere else. */
function far(f: Format, metres: number): string {
  if (f.locale !== "en-US") return f.distance(metres);
  const feet = metres * 3.28084;
  if (feet < 1000) return `${f.number(Math.round(feet / 100) * 100)} feet`;
  const miles = Math.round((metres / 1609.344) * 10) / 10;
  return `${f.number(miles)} ${f.plural(miles, { one: "mile", other: "miles" })}`;
}

export const map = {
  locate: "Your position",
  wholeCity: "The whole city",
  heart: "The middle of the city",
  credit: "Map data: OpenStreetMap contributors",
  creditMore: "Streets, water and parks",
  creditList: "Toilets",
  creditLicence: "Licence",
  osm: "OpenStreetMap contributors, Open Database Licence",
  nothing: (time: string) => `Nothing here is listed as open at ${time}.`,
  none: (f: Format, nearest: string, metres: number, octant: number) =>
    `None in this view. The nearest is ${nearest}, ${far(f, metres)} ${COMPASS[octant]}.`,
  showNearest: "Show it",
  showAll: (f: Format, count: number) => `Show all ${f.count(count)}`,
  region: "Map of the city",
  canvas:
    "The map. Arrow keys move it, plus and minus zoom, Enter picks the street in the middle, which a small cross shows.",
  still:
    "This browser cannot draw the moving map, so the picture stays still and follows the hour.",
};
