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

const here = (nearby: Near[], d: Uint8Array): Here => ({
  joint: 1,
  near: nearby,
  day: d,
});

describe("the corner's answer", () => {
  it("says until when something is listed as open within the minutes", () => {
    const a = answer(here([near(300, 960)], day([480, 960])), 10, 1.2, 14 * 60);
    expect(a.open).toEqual({ until: 960, leaveBy: null });
    expect(a.spans).toEqual([[480, 960]]);
  });

  it("uses the exact closing time when it falls inside the last quarter hour", () => {
    const a = answer(here([near(300, 1325)], day([480, 1335])), 10, 1.2, 14 * 60);
    expect(a.open).toEqual({ until: 1325, leaveBy: null });
  });

  it("names the last minute to set out when it is near", () => {
    // 600 m are 9 minutes; shut at 18:15.
    const soon = answer(here([near(600, 1095)], day([480, 1095])), 10, 1.2, 17 * 60 + 50);
    expect(soon.open).toEqual({ until: 1095, leaveBy: 1086 });
    const early = answer(here([near(600, 1095)], day([480, 1095])), 10, 1.2, 14 * 60);
    expect(early.open?.leaveBy).toBeNull();
    // A second one that never shuts takes the hurry away.
    const both = answer(
      here([near(600, 1095), near(700, null)], day([0, 1440])),
      10,
      1.2,
      17 * 60 + 50,
    );
    expect(both.open).toEqual({ until: null, leaveBy: null });
  });

  it("does not count one that shuts before you get there", () => {
    const a = answer(
      here([near(2000, null), near(600, 1095, "open", true)], day([480, 1080])),
      10,
      1.2,
      18 * 60 + 10,
    );
    expect(a.open).toBeNull();
    expect(a.late).toBe(true);
    expect(a.nearest).toEqual({ toilet: 2000, minutes: 28 });
  });

  it("goes past midnight when the list does", () => {
    const a = answer(here([near(300, 1440 + 120)], day([480, 1440])), 10, 1.2, 23 * 60);
    expect(a.open).toEqual({ until: 1560, leaveBy: null });
  });

  it("says around the clock when nothing ever shuts it", () => {
    const a = answer(here([near(300, null)], day([0, 1440])), 10, 1.2, 3 * 60);
    expect(a.open).toEqual({ until: null, leaveBy: null });
  });

  it("ignores a toilet that is listed as open but farther than the minutes", () => {
    // 10 minutes at 1.2 m/s is 720 m.
    const a = answer(here([near(800, 1320)], day()), 10, 1.2, 23 * 60);
    expect(a.open).toBeNull();
    expect(a.nearest).toEqual({ toilet: 800, minutes: 12 });
  });

  it("counts the minutes at the slow pace", () => {
    // 720 m is 10 minutes at 1.2 m/s but 15 at 0.8.
    const a = answer(here([near(700, 1320)], day([480, 1320])), 10, 0.8, 12 * 60);
    expect(a.open).toBeNull();
    expect(a.nearest?.minutes).toBe(15);
  });

  it("has no nearest when only hours-not-known ones are near", () => {
    const a = answer(here([near(100, null, "unsure")], day()), 10, 1.2, 12 * 60);
    expect(a.open).toBeNull();
    expect(a.nearest).toBeNull();
  });

  it("never rounds a walk down below what it is", () => {
    expect(walkMinutes(721, 1.2)).toBe(11);
    expect(walkMinutes(720, 1.2)).toBe(10);
    expect(walkMinutes(3, 1.2)).toBe(1);
  });
});
