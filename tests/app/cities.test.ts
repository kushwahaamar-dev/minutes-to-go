import { describe, expect, it } from "vitest";
import { closestCity, datesFrom } from "../../src/app/cities.ts";
import type { CityInfo } from "../../src/app/state.ts";

const city = (id: string): CityInfo => ({
  id,
  slug: id,
  name: id,
  streets: "",
  list: "",
  lat: 0,
  lon: 0,
});
const cities = ["newyork", "paris", "berlin", "munich", "vienna", "lyon", "hongkong"].map(
  city,
);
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

  it("is Hong Kong for east Asia, in either season", () => {
    expect(closestCity(cities, 480, winter).id).toBe("hongkong");
    expect(closestCity(cities, 540, summer).id).toBe("hongkong");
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
