import { describe, expect, it } from "vitest";
import type { CityInfo } from "../../src/app/state.ts";
import { elsewhere } from "../../src/app/where.ts";

const city = (id: string, bbox: [number, number, number, number]): CityInfo => ({
  id,
  slug: id,
  name: id,
  streets: "",
  list: "",
  lat: (bbox[1] + bbox[3]) / 2,
  lon: (bbox[0] + bbox[2]) / 2,
  bbox,
});
const cities = [
  city("paris", [2.2, 48.8, 2.5, 48.92]),
  city("berlin", [13.07, 52.3, 13.8, 52.7]),
  city("lyon", [4.76, 45.7, 4.9, 45.81]),
];

describe("where a position is that is not on the streets of the city on the screen", () => {
  it("is in the city whose box has it", () => {
    const place = elsewhere(cities, "paris", 52.52, 13.4);
    expect(place).toMatchObject({ kind: "in", city: { id: "berlin" } });
  });

  it("is still here in a part of the city that has no streets", () => {
    expect(elsewhere(cities, "paris", 48.85, 2.3).kind).toBe("here");
  });

  it("is outside every city, with the nearest one and how far", () => {
    const place = elsewhere(cities, "paris", 48.0, 2.35);
    expect(place.kind).toBe("near");
    if (place.kind !== "near") return;
    expect(place.city.id).toBe("paris");
    expect(place.metres).toBeGreaterThan(80_000);
    expect(place.metres).toBeLessThan(100_000);
  });

  it("names a city other than the one on the screen when that is nearer", () => {
    const place = elsewhere(cities, "berlin", 48.0, 2.35);
    expect(place).toMatchObject({ kind: "near", city: { id: "paris" } });
  });
});
