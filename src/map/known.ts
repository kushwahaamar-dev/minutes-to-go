import type { Label, Spot } from "../core/types.ts";
import { WORLD } from "../core/types.ts";
import { plainName } from "./labels.ts";
import { mercatorX, mercatorY } from "./view.ts";

/**
 * The names a visitor looks for first: the water and the places they have heard of. Each is
 * found by its exact text among the city's places or its names, so a name the file spells
 * differently is simply not there (`tests/map/known.test.ts` says which). A name with `at`
 * has no place in the file and sits where it is told, in latitude and longitude.
 */
export interface Known {
  text: string;
  /** What to write when the file's own name is long. */
  show?: string;
  at?: [lat: number, lon: number];
  kind?: "water";
}

export const KNOWN: Record<string, Known[]> = {
  newyork: [
    { text: "Central Park" },
    { text: "Times Square" },
    { text: "Brooklyn Bridge" },
    { text: "Hudson River", at: [40.7445, -74.0145], kind: "water" },
    { text: "East River", at: [40.7385, -73.9695], kind: "water" },
    { text: "Statue of Liberty" },
    { text: "Grand Central Terminal" },
    { text: "Washington Square Park" },
    { text: "Rockefeller Center" },
    { text: "Prospect Park" },
    { text: "Coney Island" },
    { text: "One World Trade Center", show: "World Trade Center" },
  ],
  paris: [
    { text: "La Seine", kind: "water" },
    { text: "Musée du Louvre", show: "Louvre" },
    { text: "Tour Eiffel" },
    { text: "Montmartre" },
    { text: "Cathédrale Notre-Dame de Paris", show: "Notre-Dame" },
    { text: "Arc de Triomphe" },
    { text: "Jardin du Luxembourg" },
    { text: "Basilique du Sacré-Cœur", show: "Sacré-Cœur" },
    { text: "Centre Georges Pompidou", show: "Centre Pompidou" },
    { text: "Place de la Concorde" },
    { text: "Paris Gare du Nord", show: "Gare du Nord" },
  ],
  sanfrancisco: [
    { text: "Golden Gate Bridge" },
    { text: "Union Square" },
    { text: "Golden Gate Park" },
    { text: "Fisherman's Wharf" },
    { text: "Alcatraz Island" },
    { text: "San Francisco Ferry Building", show: "Ferry Building" },
    { text: "Coit Tower" },
    { text: "Chinatown" },
    { text: "Lombard Street" },
    { text: "Lands End" },
    { text: "Haight-Ashbury" },
  ],
  bologna: [
    { text: "Piazza Maggiore" },
    { text: "Asinelli", show: "Due Torri" },
    { text: "Fiume Reno", kind: "water" },
    { text: "Piazza Santo Stefano" },
    { text: "Giardini Margherita" },
    { text: "Bologna Centrale" },
    { text: "Santuario della Madonna di San Luca", show: "San Luca" },
    { text: "Parco della Montagnola" },
  ],
  freiburg: [
    { text: "Münster Unserer Lieben Frau", show: "Münster" },
    { text: "Dreisam", kind: "water" },
    { text: "Schlossbergturm", show: "Schlossberg" },
    { text: "Martinstor" },
    { text: "Schwabentor" },
    { text: "Freiburg (Breisgau) Hauptbahnhof", show: "Hauptbahnhof" },
    { text: "Augustinermuseum" },
    { text: "Neues Rathaus" },
    { text: "Colombipark" },
  ],
  brisbane: [
    { text: "Brisbane River", kind: "water" },
    { text: "Story Bridge" },
    { text: "Queen Street Mall" },
    { text: "South Bank Parklands" },
    { text: "Roma Street Parklands" },
    { text: "Brisbane City Botanic Gardens", show: "City Botanic Gardens" },
    { text: "Brisbane City Hall Clock Tower", show: "City Hall" },
    { text: "Howard Smith Wharves" },
    { text: "Kangaroo Point Cliffs" },
    { text: "New Farm Park" },
    { text: "Victoria Bridge" },
  ],
  wellington: [
    { text: "Museum of New Zealand Te Papa Tongarewa", show: "Te Papa" },
    { text: "Wellington Botanic Garden" },
    { text: "Mount Victoria Lookout", show: "Mount Victoria" },
    { text: "Oriental Bay" },
    { text: "Zealandia" },
    { text: "Cable Car Museum", show: "Cable Car" },
    { text: "Parliament House Plaque", show: "Parliament" },
    { text: "Karori Cemetery" },
  ],
  berlin: [
    { text: "Brandenburger Tor" },
    { text: "Alexanderplatz" },
    { text: "Berlin Hauptbahnhof", show: "Hauptbahnhof" },
    { text: "Tiergarten" },
    { text: "Museumsinsel" },
    { text: "Potsdamer Platz" },
    { text: "Tempelhofer Feld" },
    { text: "Kurfürstendamm" },
    { text: "Spree", at: [52.516, 13.405], kind: "water" },
  ],
  munich: [
    { text: "Marienplatz" },
    { text: "Englischer Garten" },
    { text: "Olympiapark" },
    { text: "München Hauptbahnhof", show: "Hauptbahnhof" },
    { text: "Theresienwiese" },
    { text: "Odeonsplatz" },
    { text: "Karlsplatz (Stachus)", show: "Karlsplatz" },
    { text: "Isar", at: [48.1385, 11.593], kind: "water" },
  ],
  vienna: [
    { text: "Prater" },
    { text: "Donauinsel" },
    { text: "Wien Hauptbahnhof", show: "Hauptbahnhof" },
    { text: "Stadtpark" },
    { text: "Karlsplatz" },
    { text: "Museumsquartier" },
    { text: "Belvedere" },
    { text: "Volksgarten" },
    { text: "Augarten" },
  ],
  lyon: [
    { text: "Place Bellecour" },
    { text: "Parc de la Tête d'Or" },
    { text: "Fourvière" },
    { text: "Place des Terreaux" },
    { text: "Rhône", at: [45.7525, 4.835], kind: "water" },
    { text: "La Saône", kind: "water" },
  ],
  strasbourg: [
    { text: "Cathédrale Notre-Dame", show: "Cathédrale" },
    { text: "Parc de l'Orangerie" },
    { text: "La Petite France", show: "Petite France" },
    { text: "Gare de Strasbourg", show: "Gare" },
    { text: "Barrage Vauban" },
  ],
  cologne: [
    { text: "Kölner Dom", show: "Dom" },
    { text: "Köln Hauptbahnhof", show: "Hauptbahnhof" },
    { text: "Rhein", at: [50.9395, 6.9658], kind: "water" },
    { text: "Rheinpark" },
    { text: "Volksgarten" },
  ],
  rostock: [
    { text: "Neuer Markt" },
    { text: "Rostock Hauptbahnhof", show: "Hauptbahnhof" },
    { text: "Kröpeliner Tor" },
  ],
  hongkong: [
    { text: "Central" },
    { text: "Tsim Sha Tsui" },
    { text: "Mong Kok" },
    { text: "Victoria Park" },
    { text: "Hong Kong Park" },
  ],
};

export interface Named extends Label {
  known: true;
}

/** The known names this city has, found among its places and names, most important first. */
export function knownNames(city: string, labels: Label[], spots: Spot[]): Named[] {
  const out: Named[] = [];
  (KNOWN[city] ?? []).forEach((k, i) => {
    let x: number;
    let y: number;
    if (k.at) {
      x = mercatorX(k.at[1]) * WORLD;
      y = mercatorY(k.at[0]) * WORLD;
    } else {
      const found =
        labels.find((l) => l.text === k.text || plainName(l.text) === k.text) ??
        spots.find((s) => s.kind !== "street" && s.text === k.text);
      if (!found) return;
      x = found.x;
      y = found.y;
    }
    out.push({
      text: k.show ?? k.text,
      x,
      y,
      kind: k.kind === "water" ? "water" : "district",
      rank: -10 + i * 0.01,
      known: true,
    });
  });
  return out;
}
