/**
 * Where each city's first view opens, chosen by looking: for each well-known place, how much
 * of the street length in a box of 6 km round it is within 10 minutes of a toilet listed as
 * open at 14:00 and at 23:00. A good heart has both lit and dark streets at both hours.
 * The winners are copied by hand into src/map/hearts.ts.
 *
 *   node scripts/hearts.ts
 */
import { readdirSync, readFileSync } from "node:fs";
import type { CityList } from "../src/core/types.ts";
import { readStreets } from "../src/city/index.ts";
import { createEngine } from "../src/engine/engine.ts";
import { around } from "../src/map/framing.ts";

const ROOT = new URL("..", import.meta.url);
const HEART = 6000;

const places: Record<string, [string, number, number][]> = {
  newyork: [
    ["Times Square", 40.758, -73.9855],
    ["Union Square", 40.7359, -73.9911],
    ["City Hall", 40.7128, -74.006],
    ["Downtown Brooklyn", 40.6928, -73.9903],
    ["Grand Central", 40.7527, -73.9772],
    ["Prospect Park", 40.6602, -73.969],
    ["Williamsburg", 40.7081, -73.9571],
    ["Long Island City", 40.7447, -73.9485],
    ["Central Park", 40.7829, -73.9654],
    ["Harlem", 40.8116, -73.9465],
    ["Port Authority", 40.7569, -73.9903],
    ["Brooklyn Bridge", 40.7061, -73.9969],
  ],
  paris: [
    ["Notre-Dame", 48.853, 2.3499],
    ["Chatelet", 48.8584, 2.347],
    ["Republique", 48.8675, 2.3636],
    ["Louvre", 48.8606, 2.3376],
    ["Gare de Lyon", 48.8443, 2.3744],
    ["Sacre-Coeur", 48.8867, 2.3431],
    ["Pere Lachaise", 48.8614, 2.3933],
    ["Buttes-Chaumont", 48.8809, 2.3826],
    ["Place d'Italie", 48.8312, 2.3555],
    ["Tour Eiffel", 48.8584, 2.2945],
    ["Montparnasse", 48.8422, 2.3219],
  ],
  berlin: [
    ["Alexanderplatz", 52.5219, 13.4132],
    ["Brandenburger Tor", 52.5163, 13.3777],
    ["Potsdamer Platz", 52.5096, 13.3759],
    ["Oranienplatz", 52.5017, 13.4247],
    ["Hauptbahnhof", 52.5251, 13.3694],
    ["Tempelhofer Feld", 52.473, 13.401],
    ["Prenzlauer Berg", 52.5388, 13.4244],
    ["Schloss Charlottenburg", 52.5208, 13.2957],
    ["Ostkreuz", 52.5028, 13.469],
    ["Kollwitzplatz", 52.5385, 13.4125],
  ],
  munich: [
    ["Marienplatz", 48.1374, 11.5755],
    ["Hauptbahnhof", 48.1402, 11.5586],
    ["Odeonsplatz", 48.1427, 11.5776],
    ["Sendlinger Tor", 48.1334, 11.5665],
    ["Olympiapark", 48.1744, 11.5517],
    ["Giesing", 48.1103, 11.5748],
    ["Englischer Garten", 48.1642, 11.6055],
    ["Ostbahnhof", 48.1274, 11.6043],
  ],
  vienna: [
    ["Stephansplatz", 48.2084, 16.3731],
    ["Karlsplatz", 48.2005, 16.3697],
    ["Rathaus", 48.2108, 16.359],
    ["Schwedenplatz", 48.2117, 16.378],
    ["Prater", 48.2166, 16.3978],
    ["Westbahnhof", 48.1966, 16.3388],
    ["Schloss Schonbrunn", 48.1845, 16.3122],
    ["Belvedere", 48.1915, 16.3808],
  ],
  lyon: [
    ["Bellecour", 45.7578, 4.832],
    ["Part-Dieu", 45.7606, 4.8591],
    ["Hotel de Ville", 45.7676, 4.8346],
    ["Perrache", 45.7489, 4.8259],
    ["Croix-Rousse", 45.7746, 4.8325],
    ["Vieux Lyon", 45.7623, 4.8271],
    ["Gerland", 45.7285, 4.8264],
  ],
  hongkong: [
    ["Central", 22.2813, 114.159],
    ["Tsim Sha Tsui", 22.2976, 114.1722],
    ["Wan Chai", 22.2783, 114.1747],
    ["Mong Kok", 22.3193, 114.1694],
    ["Sheung Wan", 22.2865, 114.1515],
    ["Causeway Bay", 22.2802, 114.1838],
    ["Sham Shui Po", 22.3307, 114.1622],
    ["Kowloon Tong", 22.3367, 114.1763],
    ["Quarry Bay", 22.2879, 114.2096],
    ["Kennedy Town", 22.281, 114.1285],
  ],
};

for (const [id, spots] of Object.entries(places)) {
  const folder = new URL("public/streets/", ROOT);
  const bin = readdirSync(folder).find(
    (f) => f.startsWith(`${id}.`) && f.endsWith(".bin"),
  )!;
  const list: CityList = JSON.parse(
    readFileSync(new URL(`lists/${id}.json`, ROOT), "utf8"),
  );
  const streets = await readStreets(new Uint8Array(readFileSync(new URL(bin, folder))));
  const engine = createEngine();
  const network = await engine.load(streets, list);
  const need = { minutes: 10, pace: 1.2, stepFree: false, free: false, baby: false };
  const reaches = await Promise.all(
    [14 * 60, 23 * 60].map((minute) =>
      engine.reach({ date: "2026-12-23", minute }, need),
    ),
  );
  const { lines, joints } = network;
  const radius = 10 * 60 * 1.2 * 10;
  console.log(id);
  for (const [name, lat, lon] of spots) {
    const box = around(lon, lat, HEART);
    const share = reaches.map((reach) => {
      let lit = 0;
      let all = 0;
      for (let i = 0; i < lines.a.length; i++) {
        const a = lines.a[i]!;
        const x = joints.x[a]!;
        const y = joints.y[a]!;
        if (x < box.x0 || x > box.x1 || y < box.y0 || y > box.y1) continue;
        const m = lines.metres[i]!;
        const reached =
          Math.max(0, radius - reach.open[a]!) +
          Math.max(0, radius - reach.open[lines.b[i]!]!);
        lit += Math.min(m, reached / 10);
        all += m;
      }
      return all === 0 ? 0 : lit / all;
    });
    console.log(
      `  ${name.padEnd(20)} 14:00 ${(100 * share[0]!).toFixed(0).padStart(3)}%   23:00 ${(100 * share[1]!).toFixed(0).padStart(3)}%`,
    );
  }
}
