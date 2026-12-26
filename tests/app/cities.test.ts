import { describe, expect, it } from "vitest";
import { closestCity, datesFrom } from "../../src/app/cities.ts";
import type { CityInfo } from "../../src/app/state.ts";

const city = (id: string, first = true): CityInfo => ({
  id,
  slug: id,
  name: id,
  streets: "",
  list: "",
  lat: 0,
  lon: 0,
  first,
});
const cities = [
  city("newyork"),
  city("paris"),
  city("berlin"),
  city("cologne", false),
  city("brisbane"),
  city("wellington", false),
];
const winter = Date.UTC(2026, 11, 23, 12);
const summer = Date.UTC(2026, 6, 15, 12);

describe("the city closest to the visitor's time zone", () => {
  it("is New York for the east coast, and Chicago too", () => {
    expect(closestCity(cities, -300, winter).id).toBe("newyork");
    expect(closestCity(cities, -360, winter).id).toBe("newyork");
  });

  it("is Paris, the first of the central European cities, for Europe", () => {
    expect(closestCity(cities, 60, winter).id).toBe("paris");
    expect(closestCity(cities, 120, summer).id).toBe("paris");
    expect(closestCity(cities, 0, winter).id).toBe("paris");
  });

  it("is Brisbane for east Asia and Australia, in either season", () => {
    expect(closestCity(cities, 480, winter).id).toBe("brisbane");
    expect(closestCity(cities, 540, summer).id).toBe("brisbane");
  });

  it("never opens on a city with a poor picture, even when its clock is the same", () => {
    // Wellington is one hour ahead of Brisbane in summer and exactly the visitor's zone
    expect(closestCity(cities, 780, winter).id).toBe("brisbane");
    // Cologne keeps Paris's hour and comes first in this list, and Paris is the one that is shown
    expect(closestCity([city("cologne", false), city("paris")], 60, winter).id).toBe(
      "paris",
    );
  });

  it("falls back to all of them when none is marked", () => {
    const plain = cities.map((c) => city(c.id, false));
    expect(
      closestCity(
        plain.map(({ first, ...c }) => c),
        780,
        winter,
      ).id,
    ).toBe("wellington");
  });
});

describe("the dates", () => {
  it("are today and the thirteen days after", () => {
    const d = datesFrom("2026-12-23");
    expect(d).toHaveLength(14);
    expect(d[0]).toBe("2026-12-23");
    expect(d[13]).toBe("2027-01-05");
  });
});
