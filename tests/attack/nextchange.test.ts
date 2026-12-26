import { describe, expect, test } from "vitest";
import { addDays, nextChange, state } from "../../src/hours/index.ts";
import { CITIES, listOf } from "./helpers.ts";

/** The slow way: look at every minute of the next 15 days. */
function brute(city: string, id: string, date: string, minute: number) {
  const list = listOf(city);
  const t = list.toilets.find((x) => x.id === id)!;
  const now = state(t, { date, minute }, list);
  for (let k = 0; k < 15; k++) {
    const d = addDays(date, k);
    for (let m = 0; m < 1440; m++) {
      if (1440 * k + m <= minute) continue;
      if (state(t, { date: d, minute: m }, list) !== now) return 1440 * k + m;
    }
  }
  return null;
}

describe("'until' on the card", () => {
  test.each(CITIES)("%s: nextChange agrees with a minute by minute search", (city) => {
    const list = listOf(city);
    const readable = list.toilets.filter((t) => t.hours.read === "read");
    const sample = readable.filter((_, i) => i % Math.ceil(readable.length / 12) === 0);
    for (const t of sample) {
      for (const [date, minute] of [
        ["2026-12-23", 607],
        ["2026-12-24", 1000],
        ["2027-03-26", 1439],
        ["2026-12-23", 480],
        ["2026-12-23", 960],
        ["2026-12-23", 1320],
      ] as const) {
        expect(nextChange(t, { date, minute }, list), `${t.id} ${date} ${minute}`).toBe(
          brute(city, t.id, date, minute),
        );
      }
    }
  });
});
