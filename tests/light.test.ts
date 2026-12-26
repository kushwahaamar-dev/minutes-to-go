import { describe, expect, it } from "vitest";
import { darkness, sunTimes, type Place } from "../src/light/index.ts";
import table from "./fixtures/sun.json" with { type: "json" };

const newYork: Place = { city: "newyork", lat: 40.7, lon: -74 };
const paris: Place = { city: "paris", lat: 48.86, lon: 2.35 };

const hhmm = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

describe("sun times", () => {
  it("puts a December sunset in New York at about 16:35", () => {
    const sun = sunTimes(newYork, "2026-12-23");
    expect(Math.abs(sun.set - (16 * 60 + 35))).toBeLessThanOrEqual(4);
    expect(Math.abs(sun.rise - (7 * 60 + 15))).toBeLessThanOrEqual(4);
  });

  it("puts a December sunset in Paris at about 16:58, in Paris time", () => {
    const sun = sunTimes(paris, "2026-12-23");
    expect(hhmm(sun.set)).toMatch(/^16:5/);
  });

  it("has a late sunset in June", () => {
    expect(sunTimes(newYork, "2026-06-21").set).toBeGreaterThan(20 * 60);
  });
});

/** Sunrise and sunset from the U.S. Naval Observatory's one-day table, at the coordinates of each city in the site. */
describe("sun times against the published table", () => {
  const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

  it("covers all seven cities in all four seasons", () => {
    expect(new Set(table.map((r) => r.city)).size).toBe(7);
    expect(new Set(table.map((r) => r.date)).size).toBe(4);
  });

  for (const row of table)
    it(`${row.city} ${row.date} is within two minutes`, () => {
      const sun = sunTimes({ city: row.city, lat: row.lat, lon: row.lon }, row.date);
      expect(Math.abs(sun.rise - minutes(row.rise)), "sunrise").toBeLessThanOrEqual(2);
      expect(Math.abs(sun.set - minutes(row.set)), "sunset").toBeLessThanOrEqual(2);
    });
});

describe("darkness", () => {
  const sun = sunTimes(newYork, "2026-12-23");

  it("is 0 at noon and 1 at midnight and 4 am", () => {
    expect(darkness(12 * 60, sun)).toBe(0);
    expect(darkness(0, sun)).toBe(1);
    expect(darkness(4 * 60, sun)).toBe(1);
  });

  it("is half at sunset and takes 40 minutes", () => {
    expect(darkness(sun.set, sun)).toBeCloseTo(0.5, 1);
    expect(darkness(sun.set - 20, sun)).toBe(0);
    expect(darkness(sun.set + 20, sun)).toBe(1);
  });

  it("rises monotonically through the evening and falls through the morning", () => {
    let last = 0;
    for (let m = sun.set - 30; m <= sun.set + 30; m++) {
      const d = darkness(m, sun);
      expect(d).toBeGreaterThanOrEqual(last);
      last = d;
    }
    expect(darkness(sun.rise - 20, sun)).toBe(1);
    expect(darkness(sun.rise + 20, sun)).toBe(0);
  });
});
