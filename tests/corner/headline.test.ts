import { describe, expect, it } from "vitest";
import type { Here, Near } from "../../src/core/types.ts";
import { answer, walkMinutes } from "../../src/corner/headline.ts";

const near = (
  metres: number,
  until: number | null,
  state: Near["state"] = "open",
  late = false,
): Near => ({
  toilet: Math.round(metres),
  metres,
  state,
  until,
  late,
});

/** A day of 96 quarter hours: 2 between from and to. */
const day = (...spans: [number, number][]) => {
  const d = new Uint8Array(96);
  for (const [from, to] of spans) d.fill(2, from / 15, to / 15);
  return d;
};

/** What the engine says of a corner: the rows, and the last minute to set out for those within the minutes. */
const here = (
  nearby: Near[],
  d: Uint8Array,
  last: number | null | undefined = undefined,
): Here => ({
  joint: 1,
  off: 0,
  because: null,
  near: nearby,
  within: last === undefined ? null : { last },
  without: null,
  day: d,
});

describe("the corner's answer", () => {
  it("names the nearest one listed as open, how far and until when", () => {
    const a = answer(here([near(300, 960)], day([480, 960]), 960 - 4), 10, 1.2, 14 * 60);
    expect(a.nearest).toEqual({ toilet: 300, minutes: 5, until: 960 });
    expect(a.inTime).toBe(true);
    expect(a.leaveBy).toBeNull();
    expect(a.spans).toEqual([[480, 960]]);
  });

  it("gives the last minute to set out only when it is near", () => {
    // 600 m are 9 minutes; shut at 18:15.
    const rows = [near(600, 1095)];
    const soon = answer(here(rows, day([480, 1095]), 1086), 10, 1.2, 17 * 60 + 50);
    expect(soon.leaveBy).toBe(1086);
    const early = answer(here(rows, day([480, 1095]), 1086), 10, 1.2, 14 * 60);
    expect(early.leaveBy).toBeNull();
    // Another one that never shuts takes the hurry away.
    const both = answer(
      here([near(600, 1095), near(700, null)], day([0, 1440]), null),
      10,
      1.2,
      17 * 60 + 50,
    );
    expect(both.leaveBy).toBeNull();
  });

  it("does not count one that shuts before you get there", () => {
    const a = answer(
      here([near(600, 1095, "open", true), near(2000, null)], day([480, 1080])),
      10,
      1.2,
      18 * 60 + 10,
    );
    expect(a.inTime).toBe(false);
    expect(a.late).toBe(true);
    expect(a.nearest).toEqual({ toilet: 2000, minutes: 28, until: null });
  });

  it("goes past midnight when the list does", () => {
    const a = answer(
      here([near(300, 1440 + 120)], day([480, 1440]), null),
      10,
      1.2,
      23 * 60,
    );
    expect(a.nearest?.until).toBe(1560);
  });

  it("says the longer walk when the nearest is farther than the minutes", () => {
    // 10 minutes at 1.2 m/s is 720 m.
    const a = answer(here([near(800, 1320)], day()), 10, 1.2, 23 * 60);
    expect(a.inTime).toBe(false);
    expect(a.late).toBe(false);
    expect(a.nearest).toEqual({ toilet: 800, minutes: 12, until: 1320 });
  });

  it("counts the minutes at the slow pace", () => {
    // 720 m is 10 minutes at 1.2 m/s but 15 at 0.8.
    const a = answer(
      here([near(700, 1320)], day([480, 1320]), 1320 - 15),
      10,
      0.8,
      12 * 60,
    );
    expect(a.inTime).toBe(false);
    expect(a.nearest?.minutes).toBe(15);
    const b = answer(here([near(700, 1320)], day([480, 1320]), 1305), 15, 0.8, 12 * 60);
    expect(b.inTime).toBe(true);
  });

  it("has no nearest when only hours-not-known ones are near, and offers the nearest of those", () => {
    const a = answer(here([near(100, null, "unsure")], day()), 10, 1.2, 12 * 60);
    expect(a.nearest).toBeNull();
    expect(a.unsure).toEqual({ toilet: 100, minutes: 2 });
  });

  it("mentions a toilet whose hours are not known only when it is much nearer", () => {
    // The open one is 10 minutes away, the unsure ones 9 and 3.
    const open = near(720, null);
    const much = answer(
      here([near(220, null, "unsure"), open], day([0, 1440]), null),
      10,
      1.2,
      12 * 60,
    );
    expect(much.unsure).toEqual({ toilet: 220, minutes: 4 });
    const little = answer(
      here([near(650, null, "unsure"), open], day([0, 1440]), null),
      10,
      1.2,
      12 * 60,
    );
    expect(little.unsure).toBeNull();
  });

  it("reads the spans of the corner's own day", () => {
    const a = answer(
      here([near(300, 1320)], day([480, 1320], [1380, 1440]), 1300),
      10,
      1.2,
      12 * 60,
    );
    expect(a.spans).toEqual([
      [480, 1320],
      [1380, 1440],
    ]);
  });

  it("never rounds a walk down below what it is", () => {
    expect(walkMinutes(721, 1.2)).toBe(11);
    expect(walkMinutes(720, 1.2)).toBe(10);
    expect(walkMinutes(3, 1.2)).toBe(1);
  });
});
