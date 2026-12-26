import { readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { WORLD } from "../../src/core/types.ts";
import { knownNames } from "../../src/map/known.ts";
import { KNOWN } from "../../src/map/knownPlaces.ts";
import { mercatorX, mercatorY } from "../../src/map/view.ts";
import { plainName } from "../../src/map/labels.ts";
import { realCity } from "../real.ts";

const folder = new URL("../../public/streets/", import.meta.url);
const files = new Set(readdirSync(folder).map((f) => f.split(".")[0]));

type Ring = Int32Array;
const inside = (ring: Ring, x: number, y: number) => {
  let c = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const [xi, yi, xj, yj] = [ring[i]!, ring[i + 1]!, ring[j]!, ring[j + 1]!];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

for (const [city, names] of Object.entries(KNOWN)) {
  test(`${city}: every known name is in the city's file, and no river is on land`, async () => {
    if (!files.has(city)) return;
    const real = await realCity(city);
    if (!real) return;
    const { streets } = real;
    const found = knownNames(names, streets.labels, streets.spots);
    const missing = names
      .filter((k) => !found.some((n) => n.text === (k.show ?? k.text)))
      .map((k) => k.text);
    expect(missing).toEqual([]);
    const at = (kind: string, x: number, y: number) =>
      streets.ground.some(
        (g) =>
          g.kind === kind &&
          inside(g.rings[0]!, x, y) &&
          !g.rings.slice(1).some((h) => inside(h, x, y)),
      );
    for (const k of names.filter((n) => n.at)) {
      const x = mercatorX(k.at![1]) * WORLD;
      const y = mercatorY(k.at![0]) * WORLD;
      // in the water, or beyond the data where the water goes on in the same colour
      const dry = !at("water", x, y) && (at("land", x, y) || at("green", x, y));
      expect(dry, `${k.text} is on land`).toBe(false);
    }
    expect(found.every((n) => plainName(n.text) === n.text || city === "hongkong")).toBe(
      true,
    );
  });
}

test("a name that is not in the file is left out, not drawn somewhere else", () => {
  expect(knownNames([{ text: "Eiffel Tower" }], [], [])).toEqual([]);
});
