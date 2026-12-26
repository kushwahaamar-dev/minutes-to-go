import { describe, expect, test } from "vitest";
import { now } from "../../src/hours/index.ts";

const ZONES: Record<string, string> = {
  newyork: "America/New_York",
  london: "Europe/London",
  paris: "Europe/Paris",
  lyon: "Europe/Paris",
  berlin: "Europe/Berlin",
  munich: "Europe/Berlin",
  vienna: "Europe/Vienna",
  hongkong: "Asia/Hong_Kong",
};

/** The wall clock read another way: from the offset the zone has at that instant. */
function wall(zone: string, at: number): { date: string; minute: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    timeZoneName: "longOffset",
  }).formatToParts(at);
  const name = parts.find((p) => p.type === "timeZoneName")!.value; // "GMT-05:00"
  const sign = name.includes("-") ? -1 : 1;
  const m = /(\d\d):(\d\d)/.exec(name);
  const offset = m ? sign * (Number(m[1]) * 60 + Number(m[2])) : 0;
  const local = new Date(at + offset * 60_000);
  return {
    date: local.toISOString().slice(0, 10),
    minute: local.getUTCHours() * 60 + local.getUTCMinutes(),
  };
}

describe("the city's clock", () => {
  test.each(Object.keys(ZONES))(
    "%s: every quarter hour of the days the clocks change, 2026 to 2028",
    (city) => {
      const days = [
        "2026-03-08",
        "2026-03-29",
        "2026-10-25",
        "2026-11-01",
        "2027-03-14",
        "2027-03-28",
        "2027-10-31",
        "2027-11-07",
        "2028-03-12",
        "2028-03-26",
        "2028-10-29",
        "2028-11-05",
        "2028-02-29",
      ];
      for (const day of days) {
        const start = Date.parse(`${day}T00:00:00Z`) - 12 * 3_600_000;
        for (let i = 0; i < 4 * 48; i++) {
          const at = start + i * 15 * 60_000;
          expect(now(city, at), new Date(at).toISOString()).toEqual(
            wall(ZONES[city]!, at),
          );
        }
      }
    },
  );
});
