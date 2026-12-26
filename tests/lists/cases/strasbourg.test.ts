import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  strasbourg,
  strasbourgHours,
  strasbourgKind,
  strasbourgName,
} from "../../../data/lists/cities/strasbourg.ts";
import { state } from "../../../src/hours/index.ts";
import { list, toilet } from "../../helpers.ts";
import { actual, expected } from "../notation.ts";
import { ROWS } from "./strasbourg.ts";

const TODAY = "2026-12-26";
const sample = () =>
  readFileSync(join(import.meta.dirname, "..", "samples", "strasbourg.json"), "utf8");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(`${TODAY}T12:00:00Z`));
});
afterEach(() => vi.useRealTimers());

test("there are at least 25 real rows", () => {
  expect(ROWS.length).toBeGreaterThanOrEqual(25);
});

test.each(ROWS)("%s: %j", (_name, periods, answer) => {
  const want = expected(answer);
  const got = strasbourgHours(periods, TODAY);
  expect(got.read).toBe(want.read);
  if (want.read !== "read") {
    expect(got.seasons).toEqual([]);
    return;
  }
  expect(actual(got)).toEqual(want.cells);
  expect(got.holidays).toBe(want.holidays);
  expect(got.seasons.every((s) => s.outside === "shut")).toBe(true);
});

const week = (from: string, to: string) =>
  [0, 1, 2, 3, 4, 5, 6].map((d) => ({
    dayOfWeek: String(d),
    startHour: from,
    endHour: to,
  }));
const period = (extra: object) =>
  JSON.stringify([
    {
      periodName: { fr_FR: "Saison" },
      alwaysOpen: 0,
      schedules: week("09:00", "18:00"),
      ...extra,
    },
  ]);

test("a dated period with a month to run is a season of those months", () => {
  const h = strasbourgHours(
    period({ startDate: "2026-11-02", endDate: "2027-04-30" }),
    TODAY,
  );
  expect(h.read).toBe("read");
  expect(h.seasons).toHaveLength(1);
  expect([h.seasons[0]!.from, h.seasons[0]!.to]).toEqual(["11-02", "04-30"]);
});

test("a dated period that ends within a month says nothing about what follows", () => {
  expect(
    strasbourgHours(period({ startDate: "2026-11-02", endDate: "2027-01-10" }), TODAY)
      .read,
  ).toBe("unread");
});

test("a period that has not started or has ended is not the week", () => {
  expect(
    strasbourgHours(period({ startDate: "2027-05-02", endDate: "2027-10-31" }), TODAY)
      .read,
  ).toBe("unread");
  expect(
    strasbourgHours(period({ startDate: "2025-05-02", endDate: "2025-10-31" }), TODAY)
      .read,
  ).toBe("unread");
});

test("a named season without dates is not read as the whole year", () => {
  expect(strasbourgHours(period({}), TODAY).read).toBe("unread");
});

test("two periods that both cover the day are unread, not guessed", () => {
  const usual = { periodName: { fr_FR: "Horaires habituels" }, alwaysOpen: 1 };
  expect(
    strasbourgHours(
      JSON.stringify([usual, { ...usual, alwaysOpen: 0, schedules: [] }]),
      TODAY,
    ).read,
  ).toBe("unread");
});

test("hours that cannot be a time are unread", () => {
  const bad = JSON.stringify([
    {
      periodName: { fr_FR: "Horaires habituels" },
      alwaysOpen: 0,
      schedules: [{ dayOfWeek: "7", startHour: "07:00", endHour: "20:00" }],
    },
  ]);
  expect(strasbourgHours(bad, TODAY).read).toBe("unread");
  expect(strasbourgHours(null, TODAY).read).toBe("none");
});

test("a closing hour before the opening hour runs past midnight", () => {
  const h = strasbourgHours(
    JSON.stringify([
      {
        periodName: { fr_FR: "Horaires habituels" },
        alwaysOpen: 0,
        schedules: [{ dayOfWeek: "4", startHour: "22:00", endHour: "02:00" }],
      },
    ]),
    TODAY,
  );
  expect(h.seasons[0]!.week[4]).toEqual([[1320, 1560]]);
});

test("the name is the French one even when the export cuts the field short", () => {
  const cut =
    '{"en_US": "Toilets at Baggersee Lake", "fr_FR": "Toilettes Plan d\'eau du Baggersee", "de_DE": "Toiletten am Bagg';
  expect(strasbourgName(cut)).toBe("Toilettes Plan d'eau du Baggersee");
  expect(() => strasbourgName('{"en_US": "x"}')).toThrow("no French name");
});

test("kind comes from the words of the name", () => {
  expect(strasbourgKind("Toilettes publiques Marché Neudorf")).toBe("market");
  expect(strasbourgKind("Toilettes Parking Coop")).toBe("building");
  expect(strasbourgKind("Toilettes Parc des Romains")).toBe("park");
  expect(strasbourgKind("Toilettes publiques place Kléber")).toBe("street");
});

test("the sample parses: ids, access, step-free and the last change", () => {
  const { toilets, changed } = strasbourg.parse({ data: sample() });
  expect(toilets).toHaveLength(12);
  expect(changed).toBe("2026-12-08");
  const by = (n: string) => toilets.find((t) => t.name.includes(n))!;
  expect(by("Marché Neudorf")).toBeUndefined();
  expect(by("Bowling (dans")).toMatchObject({ access: "ask", kind: "building" });
  expect(by("piscine du Wacken")).toMatchObject({ access: "ask" });
  expect(by("Marne")).toMatchObject({ access: "public", kind: "street", working: true });
  expect(by("Marne").id).toBe("strasbourg-684082");
  expect(by("Marne").link).toBe(
    "https://www.strasbourg.eu/lieu/-/entity/id/684082/toilettes-publiques-marne",
  );
  expect(by("Marne").touched).toBe("2026-12-04");
  expect(by("place Broglie").hours.read).toBe("unread");
  expect(by("P+R Wolfisheim").where).toBe("Route de Wasselonne 67202 Wolfisheim");
  expect(toilets.every((t) => t.urinalOnly === false && t.free === null)).toBe(true);
  expect(toilets.map((t) => t.stepFree)).toContain(true);
  expect(toilets.map((t) => t.stepFree)).not.toContain(false);
});

test("the market toilets are listed as open on a Saturday morning and shut on a Wednesday", () => {
  const { toilets } = strasbourg.parse({ data: sample() });
  const marne = toilets.find((t) => t.name.includes("Marne"))!;
  // Strasbourg has no clock entry yet; Lyon runs on the same zone and none of these days is a holiday.
  const at = (date: string, minute: number) =>
    state(toilet(marne.hours), { date, minute }, list("lyon"));
  expect(at("2026-12-19", 8 * 60)).toBe("open");
  expect(at("2026-12-23", 8 * 60)).toBe("shut");
  expect(at("2026-12-19", 15 * 60)).toBe("shut");
});

test("Strasbourg stops when the list loses a column", () => {
  const gone = sample().replaceAll('"periods"', '"horaires"');
  expect(() => strasbourg.parse({ data: gone })).toThrow("columns gone: periods");
});
