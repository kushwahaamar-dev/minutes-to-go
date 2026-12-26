import { describe, expect, it } from "vitest";
import { summarise } from "../src/clock/summary.ts";
import type { Day } from "../src/core/types.ts";

const dayOf = (hourly: number[]): Day => ({
  date: "2026-12-23",
  open: Uint16Array.from({ length: 96 }, (_, q) => hourly[Math.floor(q / 4)]!),
  unsure: new Uint16Array(96),
  holiday: null,
});

describe("what the day does", () => {
  it("says when most are listed and how far they fall (New York)", () => {
    const ny = [
      7, 7, 7, 7, 7, 7, 10, 300, 600, 700, 746, 746, 746, 740, 700, 500, 241, 200, 145,
      100, 80, 65, 40, 15,
    ];
    const s = summarise(dayOf(ny));
    expect(s.kind).toBe("falls");
    if (s.kind === "falls") {
      expect(s.peak).toBe(10 * 60);
      expect(s.at).toBe(16 * 60);
      expect(s.share).toBe("twoThirds");
    }
  });

  it("says nothing changes much until the evening fall (Paris)", () => {
    const paris = Array.from({ length: 24 }, (_, h) =>
      h < 6 ? 151 : h < 22 ? 409 : h < 23 ? 380 : 165,
    );
    expect(summarise(dayOf(paris))).toEqual({ kind: "steady", until: 23 * 60 });
  });

  it("knows a flat day and an empty one", () => {
    expect(summarise(dayOf(Array(24).fill(773))).kind).toBe("flat");
    expect(summarise(dayOf(Array(24).fill(0))).kind).toBe("none");
  });
});
