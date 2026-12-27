import type { Format } from "../format.ts";

const COMPASS = [
  "nördlich",
  "nordöstlich",
  "östlich",
  "südöstlich",
  "südlich",
  "südwestlich",
  "westlich",
  "nordwestlich",
];

export const map = {
  locate: "Mein Standort",
  wholeCity: "Ganze Stadt",
  heart: "Stadtmitte",
  credit: "Kartendaten: OpenStreetMap contributors",
  creditMore: "Straßen, Gewässer und Parks",
  creditList: "Toiletten",
  creditLicence: "Lizenz",
  osm: "OpenStreetMap contributors, Open Database Licence",
  nothing: (time: string) =>
    `Um ${time}\u00a0Uhr ist hier laut\u00a0Liste nichts geöffnet.`,
  none: (f: Format, nearest: string, metres: number, octant: number) =>
    `Im Ausschnitt ist keine. Die nächste, ${nearest}, liegt ${f.distance(metres)} ${COMPASS[octant]}.`,
  showNearest: "Zeigen",
  showAll: (f: Format, count: number) => `Alle ${f.count(count)} zeigen`,
  region: "Karte der Stadt",
  canvas:
    "Die Karte. Mit den Pfeiltasten verschieben, mit Plus und Minus zoomen, mit der Eingabetaste die Straße in der Mitte wählen, die ein kleines Kreuz zeigt.",
  still:
    "Dieser Browser kann die bewegliche Karte nicht zeichnen, deshalb bleibt das Bild stehen und folgt der Uhrzeit.",
};
