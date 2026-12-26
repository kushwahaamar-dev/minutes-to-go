import { describe, expect, it } from "vitest";
import { changeOn } from "../src/clock/changes.ts";
import { daySentence } from "../src/clock/sentence.ts";
import { summarise } from "../src/clock/summary.ts";
import type { Need } from "../src/core/types.ts";
import { createEngine } from "../src/engine/engine.ts";
import { addDays, dayNumber, holidayOn } from "../src/hours/index.ts";
import { formatFor, wordsFor } from "../src/words/index.ts";
import { realCity } from "./real.ts";

const CITIES = ["newyork", "paris", "berlin", "vienna", "munich", "lyon", "hongkong"];
/** A Wednesday, a Saturday, a Sunday, Christmas Day, New Year's Day and the nights the clocks change. */
const DATES = [
  "2026-12-23",
  "2026-12-26",
  "2026-12-27",
  "2026-12-25",
  "2027-01-01",
  "2027-03-14",
  "2027-03-28",
  "2027-10-31",
  "2027-11-07",
];
const FILTERS: Partial<Need>[] = [
  {},
  { stepFree: true },
  { free: true },
  { baby: true },
  { stepFree: true, free: true, baby: true },
];
const w = wordsFor("en").clock;

describe("the sentence under the clock, on real days", () => {
  for (const name of CITIES) {
    it(`is true to the figures of ${name} on every day and with every filter`, async () => {
      const city = await realCity(name);
      expect(city, `no files for ${name}`).not.toBeNull();
      const engine = createEngine();
      await engine.load(city!.streets, city!.list);
      const f = formatFor("en", name);
      const seen = new Set<string>();
      for (const date of DATES)
        for (const filter of FILTERS) {
          const need: Need = {
            minutes: 10,
            pace: 1.2,
            stepFree: false,
            free: false,
            baby: false,
            ...filter,
          };
          const label = `${name} ${date} ${JSON.stringify(filter)}`;
          const day = await engine.day(date, need);
          const change = changeOn(name, date);
          const text = daySentence(w, f, day, change);
          const gap = change?.kind === "forward" ? change : null;
          const s = summarise(day, gap);
          const peak = Math.max(...day.open);

          expect(text.length, label).toBeGreaterThan(10);
          expect(text.length, label).toBeLessThan(170);
          expect(text, label).not.toMatch(/\b(is|are) open\b|undefined|NaN|\bnull\b/);
          expect(day.holiday, label).toBe(holidayOn(name, dayNumber(date)));
          if (day.holiday)
            expect(text.startsWith(w.holiday(day.holiday)), label).toBe(true);
          if (change) expect(text, label).toContain("clocks go");
          seen.add(s.kind);

          if (s.kind === "none") expect(peak, label).toBe(0);
          else if (s.kind === "flat") {
            expect(s.high, label).toBe(peak);
            expect(s.low, label).toBeLessThanOrEqual(s.high);
          } else {
            const [a, b] = [day.open[s.from / 15]!, day.open[s.to / 15]!];
            expect(s.to - s.from, label).toBe(120);
            expect(s.n, label).toBe(s.kind === "fall" ? a - b : b - a);
            expect(s.n, label).toBeGreaterThanOrEqual(peak * 0.2);
            expect(s.n, label).toBeLessThanOrEqual(peak);
            if (gap)
              for (const at of [s.from, s.to])
                expect(at < gap.from || at >= gap.to, label).toBe(true);
          }
        }
      expect(seen.size, `${name} only ever said ${[...seen]}`).toBeGreaterThan(0);
    }, 60_000);
  }

  it("says a fall in the evening for New York and Paris on an ordinary Wednesday", async () => {
    for (const name of ["newyork", "paris"]) {
      const city = (await realCity(name))!;
      const engine = createEngine();
      await engine.load(city.streets, city.list);
      const day = await engine.day("2026-12-23", {
        minutes: 10,
        pace: 1.2,
        stepFree: false,
        free: false,
        baby: false,
      });
      const s = summarise(day);
      expect(s.kind, name).toBe("fall");
      if (s.kind === "fall") {
        expect(s.from, name).toBeGreaterThanOrEqual(13 * 60);
        expect(s.to, name).toBeLessThanOrEqual(23 * 60 + 45);
      }
    }
  }, 60_000);

  it("looks two weeks ahead without trouble", async () => {
    const city = (await realCity("newyork"))!;
    const engine = createEngine();
    await engine.load(city.streets, city.list);
    const need = { minutes: 10, pace: 1.2, stepFree: false, free: false, baby: false };
    for (let i = 0; i < 14; i++) {
      const day = await engine.day(addDays("2026-12-26", i), need);
      expect(
        daySentence(w, formatFor("en", "newyork"), day, null).length,
      ).toBeGreaterThan(10);
    }
  }, 60_000);
});
