import { describe, expect, it } from "vitest";
import { daySentence } from "../src/clock/sentence.ts";
import { summarise } from "../src/clock/summary.ts";
import type { Day } from "../src/core/types.ts";
import { formatFor, wordsFor } from "../src/words/index.ts";

const dayOf = (hourly: number[], holiday: string | null = null): Day => ({
  date: "2026-12-23",
  open: Uint16Array.from({ length: 96 }, (_, q) => hourly[Math.floor(q / 4)]!),
  unsure: new Uint16Array(96),
  holiday,
});

const NEW_YORK = [
  7, 7, 7, 7, 7, 7, 10, 300, 600, 700, 746, 746, 746, 740, 700, 500, 241, 200, 145, 100,
  80, 65, 40, 15,
];
const w = wordsFor("en").clock;

describe("what the day does", () => {
  it("is the biggest fall over two hours, on the hour when it can be (New York)", () => {
    expect(summarise(dayOf(NEW_YORK))).toEqual({
      kind: "fall",
      n: 700 - 241,
      from: 14 * 60,
      to: 16 * 60,
    });
    expect(daySentence(w, formatFor("en", "paris"), dayOf(NEW_YORK), null)).toBe(
      "459 fewer are listed as open at 16:00 than at 14:00.",
    );
  });

  it("says so in American English for New York", () => {
    expect(daySentence(w, formatFor("en", "newyork"), dayOf(NEW_YORK), null)).toBe(
      "459 fewer are listed as open at 4 pm than at 2 pm.",
    );
  });

  it("prefers a fall to a bigger rise, because the evening is what the page is about", () => {
    const opens = Array.from({ length: 24 }, (_, h) =>
      h < 6 ? 10 : h < 8 ? 500 : h < 20 ? 520 : 400,
    );
    expect(summarise(dayOf(opens)).kind).toBe("fall");
  });

  it("says a rise when nothing falls much", () => {
    const opens = Array.from({ length: 24 }, (_, h) => (h < 7 ? 20 : h < 9 ? 300 : 320));
    expect(summarise(dayOf(opens))).toEqual({
      kind: "rise",
      n: 280,
      from: 5 * 60,
      to: 7 * 60,
    });
  });

  it("says how many are listed on a day that stays level", () => {
    expect(summarise(dayOf(Array(24).fill(773)))).toEqual({
      kind: "flat",
      low: 773,
      high: 773,
    });
    const level = Array.from({ length: 24 }, (_, h) => (h < 6 ? 307 : 367));
    expect(daySentence(w, formatFor("en", "berlin"), dayOf(level), null)).toBe(
      "Between 307 and 367 are listed as open through the day.",
    );
    expect(
      daySentence(w, formatFor("en", "berlin"), dayOf(Array(24).fill(1)), null),
    ).toBe("1 is listed as open all day.");
  });

  it("knows an empty day", () => {
    expect(summarise(dayOf(Array(24).fill(0))).kind).toBe("none");
    expect(daySentence(w, formatFor("en", "paris"), dayOf(Array(24).fill(0)), null)).toBe(
      "Nothing is listed as open on this day.",
    );
  });

  it("names the holiday first", () => {
    expect(
      daySentence(
        w,
        formatFor("en", "paris"),
        dayOf(Array(24).fill(151), "Christmas Day"),
        null,
      ),
    ).toBe("Public holiday: Christmas Day. 151 are listed as open all day.");
  });

  it("does not measure over the hour that does not exist", () => {
    const night = Array.from({ length: 24 }, (_, h) => (h < 2 ? 400 : h < 3 ? 380 : 100));
    const gap = { kind: "forward" as const, from: 120, to: 180 };
    const s = summarise(dayOf(night), gap);
    expect(s.kind).toBe("fall");
    if (s.kind === "fall") {
      for (const at of [s.from, s.to]) expect(at < 120 || at >= 180).toBe(true);
    }
  });

  it("says what the night of the clock change does to the picture", () => {
    const f = formatFor("en", "paris");
    const day = dayOf(Array(24).fill(100));
    expect(daySentence(w, f, day, { kind: "forward", from: 120, to: 180 })).toBe(
      "100 are listed as open all day. The clocks go forward at 02:00: there is no 02:00 to 03:00.",
    );
    expect(daySentence(w, f, day, { kind: "back", from: 120, to: 180 })).toBe(
      "100 are listed as open all day. The clocks go back at 03:00: 02:00 to 03:00 comes twice and is drawn once.",
    );
  });
});
