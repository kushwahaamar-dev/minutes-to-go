import { describe, expect, it } from "vitest";
import type { Day } from "../src/core/types.ts";
import { DAY_MS, nextHour, quarterAt, remaining, schedule } from "../src/clock/play.ts";

const dayOf = (open: (q: number) => number): Day => ({
  date: "2026-12-23",
  open: Uint16Array.from({ length: 96 }, (_, q) => open(q)),
  unsure: new Uint16Array(96),
  holiday: null,
});

/** 700 listed until 16:00, 100 from 16:15. */
const cliff = dayOf((q) => (q < 64 ? 700 : 100));

describe("playing the day", () => {
  it("takes about twelve seconds for the whole day, whatever the day does", () => {
    for (const day of [cliff, dayOf(() => 50), dayOf(() => 0), null]) {
      const s = schedule(day);
      expect(s[0]).toBe(0);
      expect(s[96]).toBeCloseTo(DAY_MS, 6);
      for (let q = 0; q < 96; q++) expect(s[q + 1]).toBeGreaterThan(s[q]!);
    }
  });

  it("lingers where many shut at once", () => {
    const s = schedule(cliff);
    const quarter = (q: number) => s[q + 1]! - s[q]!;
    expect(quarter(63)).toBeGreaterThan(quarter(10) * 10);
    expect(quarter(10)).toBeGreaterThan(40);
    expect(quarter(10)).toBeLessThan(120);
  });

  it("goes on from the chosen quarter and stops at the end", () => {
    const s = schedule(cliff);
    expect(quarterAt(s, 56, 0)).toBe(56);
    expect(quarterAt(s, 56, s[57]! - s[56]! + 1)).toBe(57);
    expect(quarterAt(s, 56, 1e9)).toBe(95);
    expect(remaining(s, 56)).toBeLessThan(remaining(s, 0));
    expect(remaining(s, 0)).toBeCloseTo(DAY_MS, 6);
  });

  it("steps by whole hours with reduced motion", () => {
    expect(nextHour(14 * 60)).toBe(15 * 60);
    expect(nextHour(14 * 60 + 45)).toBe(15 * 60);
    expect(nextHour(23 * 60)).toBe(24 * 60);
  });
});
