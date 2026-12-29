import { describe, expect, test } from "vitest";
import fixtures from "../fixtures/sun-hours.json";
import { SUNRISE, SUNSET } from "../../src/core/types.ts";
import { sunTimes } from "../../src/hours/sun.ts";
import { nextChange, state } from "../../src/hours/index.ts";
import { hours, list, season, toilet } from "../helpers.ts";

const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

/**
 * The fixtures are the US Naval Observatory's published rise and set table
 * (https://aa.usno.navy.mil/api/rstt/oneday), read on 2026-12-26 for the solstices and an
 * equinox or two of 2026 and 2027 in eight cities from 53 degrees north to 41 south. The
 * table gives whole minutes, so a minute either way is the rounding. Edmonton on
 * 2026-12-23 was read again on 2026-12-28 at UTC-6, after Alberta stayed on Alberta Time.
 */
describe("sunrise and sunset against the published table", () => {
  for (const row of fixtures) {
    test(`${row.city} ${row.date}`, () => {
      const sun = sunTimes(row.lat, row.lon, row.date, row.zone)!;
      expect(Math.abs(sun.rise - minutes(row.rise))).toBeLessThanOrEqual(1);
      expect(Math.abs(sun.set - minutes(row.set))).toBeLessThanOrEqual(1);
    });
  }
});

test("a place where the sun does not set has no sun times", () => {
  expect(sunTimes(78.22, 15.65, "2027-06-21", "Arctic/Longyearbyen")).toBeNull();
});

describe("a toilet open from sunrise to sunset", () => {
  const day = [[SUNRISE, SUNSET]] as [number, number][];
  const t = toilet(
    hours([season([day, day, day, day, day, day, day])], { raw: "Daylight hours" }),
  );
  const brisbane = list("brisbane");
  // 2026-12-23 in Brisbane: sunrise 04:50, sunset 18:43 (US Naval Observatory).
  const at = (hhmm: string) =>
    state(t, { date: "2026-12-23", minute: minutes(hhmm) }, brisbane);

  test.each([
    ["03:00", "shut"],
    ["04:19", "shut"],
    ["04:20", "unsure"],
    ["05:19", "unsure"],
    ["05:20", "open"],
    ["12:00", "open"],
    ["18:12", "open"],
    ["18:13", "unsure"],
    ["19:12", "unsure"],
    ["19:13", "shut"],
    ["23:00", "shut"],
  ])("at %s it is %s", (hhmm, want) => {
    expect(at(hhmm)).toBe(want);
  });

  test("the next change is the start of the unsure half hour before dusk", () => {
    const next = nextChange(
      t,
      { date: "2026-12-23", minute: minutes("12:00") },
      brisbane,
    );
    expect(next).toBe(minutes("18:13"));
  });

  test("at night the next change is the unsure time before the sun comes up", () => {
    const next = nextChange(
      t,
      { date: "2026-12-23", minute: minutes("23:00") },
      brisbane,
    );
    // 2026-12-24 sunrise is 04:51, so the unsure time starts at 04:21 of the next day.
    expect(next).toBe(1440 + minutes("04:21"));
  });

  test("with no position for the city the sun is unsure, never open", () => {
    expect(state(t, { date: "2026-12-23", minute: 720 }, list("paris"))).toBe("unsure");
  });
});
