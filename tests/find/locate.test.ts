import { describe, expect, it } from "vitest";
import { placeInCity } from "../../src/find/locate.ts";
import { streetSpots } from "../../src/find/streets.ts";
import { realCity } from "../real.ts";

describe("a position in a city", async () => {
  const york = (await realCity("newyork"))!.streets;

  it("becomes a place on the streets when it is in the city", () => {
    const at = placeInCity(york, 40.758, -73.9855, 20);
    expect(at).toMatchObject({ x: expect.any(Number), y: expect.any(Number) });
  });

  it("is outside when no street of the city is near", () => {
    // Hoboken, across the Hudson.
    expect(placeInCity(york, 40.745, -74.03, 20)).toBe("outside");
    // Paris.
    expect(placeInCity(york, 48.8566, 2.3522, 20)).toBe("outside");
    // The Atlantic, a long way out.
    expect(placeInCity(york, 40.4, -73.0, 20)).toBe("outside");
  });

  it("is too rough when it is only known to within more than a kilometre", () => {
    expect(placeInCity(york, 40.758, -73.9855, 3000)).toBe("rough");
    expect(placeInCity(york, 40.758, -73.9855, 900)).toMatchObject({
      x: expect.any(Number),
    });
  });

  it("is wrong when it is not a place on Earth", () => {
    expect(placeInCity(york, Number.NaN, -73.98, 20)).toBe("wrong");
    expect(placeInCity(york, 40.7, 200, 20)).toBe("wrong");
    expect(placeInCity(york, 91, 0, 20)).toBe("wrong");
  });
});

describe("a place for every named street", async () => {
  const york = (await realCity("newyork"))!.streets;
  const spots = streetSpots(york);

  it("has each name at least once, and long streets once for each stretch", () => {
    const named = new Set(spots.map((s) => s.text));
    expect(named.size).toBe(new Set(york.names.slice(1)).size);
    expect(spots.filter((s) => s.text === "Broadway").length).toBeGreaterThan(2);
  });

  it("puts a spot on one of the street's own lines", () => {
    const { lines } = york;
    const w72 = spots.find((s) => s.text === "West 72nd Street")!;
    let nearest = Infinity;
    for (let i = 0; i < lines.name.length; i++) {
      if (york.names[lines.name[i]!] !== "West 72nd Street") continue;
      const a = lines.first[i]!;
      const b = lines.first[i + 1]! - 1;
      const mx = (lines.x[a]! + lines.x[b]!) / 2;
      const my = (lines.y[a]! + lines.y[b]!) / 2;
      nearest = Math.min(nearest, Math.hypot(mx - w72.x, my - w72.y));
    }
    expect(nearest).toBeLessThan(1);
  });
});
