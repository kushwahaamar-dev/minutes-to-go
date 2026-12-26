import { describe, expect, it } from "vitest";
import type { Hours, Toilet } from "../../src/core/types.ts";
import { mappedBeside, osmHours, readOsmHours } from "../../src/corner/osm.ts";
import { dayRuns, intervalsOn, seasonOn } from "../../src/corner/hours.ts";

const every = (...spans: [number, number][]): Hours["seasons"][number]["week"] =>
  Array.from({ length: 7 }, () => spans) as never;

const toilet = (over: Partial<Toilet>): Toilet => ({
  id: "x",
  from: "list",
  name: "x",
  where: null,
  lon: -73.98,
  lat: 40.75,
  kind: "street",
  working: true,
  note: null,
  hours: { raw: null, read: "none", seasons: [], holidays: null },
  access: "public",
  urinalOnly: false,
  free: null,
  price: null,
  stepFree: null,
  baby: null,
  touched: null,
  link: null,
  ...over,
});

describe("OpenStreetMap hours", () => {
  it("reads the plain cases", () => {
    expect(readOsmHours("24/7")?.every((d) => d[0]![1] === 1440)).toBe(true);
    const week = readOsmHours("Mo-Fr 08:00-20:00; Sa 10:00-16:00; Su off")!;
    expect(week[0]).toEqual([[480, 1200]]);
    expect(week[4]).toEqual([[480, 1200]]);
    expect(week[5]).toEqual([[600, 960]]);
    expect(week[6]).toEqual([]);
    expect(readOsmHours("Mo,We 08:00-12:00,14:00-18:00")![2]).toEqual([
      [480, 720],
      [840, 1080],
    ]);
    expect(readOsmHours("08:00-22:00")![3]).toEqual([[480, 1320]]);
    expect(readOsmHours("Mo-Fr 08:00-12:00,Sa 09:00-12:00")![5]).toEqual([[540, 720]]);
  });

  it("runs over midnight and to 24:00", () => {
    expect(readOsmHours("Mo-Su 18:00-02:00")![0]).toEqual([[1080, 1560]]);
    expect(readOsmHours("Mo-Su 00:00-24:00")![0]).toEqual([[0, 1440]]);
  });

  it("does not guess at what it cannot read", () => {
    for (const raw of [
      "Mo-Fr 08:00-20:00; PH off",
      "sunrise-sunset",
      "Mo-Fr 08:00-20:00 open",
      "Jan-Mar Mo-Fr 08:00-20:00",
      "by appointment",
      "",
    ])
      expect(readOsmHours(raw), raw).toBeNull();
  });

  it("says they differ only when both can be read", () => {
    const list = toilet({
      hours: {
        raw: "8am-4pm",
        read: "read",
        seasons: [{ week: every([480, 960]), outside: "shut" }],
        holidays: null,
      },
    });
    const osm = (raw: string) =>
      toilet({ from: "osm", hours: { raw, read: "none", seasons: [], holidays: null } });
    expect(osmHours(list, osm("Mo-Su 08:00-16:00"), "2026-12-23")).toEqual({
      raw: "Mo-Su 08:00-16:00",
      differs: false,
    });
    expect(osmHours(list, osm("Mo-Su 08:00-22:00"), "2026-12-23")?.differs).toBe(true);
    expect(osmHours(list, osm("Mo-Su sunrise-sunset"), "2026-12-23")?.differs).toBeNull();
    expect(osmHours(list, osm("24/7"), "2026-12-23")?.differs).toBe(true);
    expect(osmHours(list, toilet({ from: "osm" }), "2026-12-23")).toBeNull();
    const unread = toilet({
      hours: { raw: "see the sign", read: "unread", seasons: [], holidays: null },
    });
    expect(osmHours(unread, osm("Mo-Su 08:00-16:00"), "2026-12-23")?.differs).toBeNull();
  });

  it("finds the OpenStreetMap toilet that stands within 40 metres, and not one beyond", () => {
    const mine = toilet({});
    const close = toilet({ id: "a", from: "osm", lon: -73.98 + 0.0002, lat: 40.75 });
    const far = toilet({ id: "b", from: "osm", lon: -73.98 + 0.001, lat: 40.75 });
    expect(mappedBeside(mine, [far, close])?.id).toBe("a");
    expect(mappedBeside(mine, [far])).toBeNull();
  });
});

describe("hours of a week", () => {
  const hours: Hours = {
    raw: null,
    read: "read",
    seasons: [
      { from: "04-01", to: "10-31", week: every([480, 1200]), outside: "unsure" },
      { from: "11-01", to: "03-31", week: every([480, 960]), outside: "shut" },
    ],
    holidays: null,
  };

  it("finds the season of a date, also across New Year", () => {
    expect(seasonOn(hours, "2026-12-23")?.outside).toBe("shut");
    expect(seasonOn(hours, "2026-07-01")?.outside).toBe("unsure");
    expect(intervalsOn(hours, "2026-12-23")).toEqual([[480, 960]]);
    expect(
      intervalsOn({ ...hours, seasons: [hours.seasons[0]!] }, "2026-12-23"),
    ).toBeNull();
  });

  it("puts days with the same hours together", () => {
    const week = every([480, 960]);
    week[5] = [];
    week[6] = [];
    expect(dayRuns(week).map((r) => [r.from, r.to])).toEqual([
      [0, 4],
      [5, 6],
    ]);
  });
});
