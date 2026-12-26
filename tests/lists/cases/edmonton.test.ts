import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import {
  edmonton,
  edmontonHours,
  stepFreeOf,
} from "../../../data/lists/cities/edmonton.ts";
import { readHours } from "../../../data/lists/hours.ts";
import { actual, expected } from "../notation.ts";
import { CASES } from "./edmonton.ts";

const sample = (name: string) =>
  readFileSync(join(import.meta.dirname, "..", "samples", name), "utf8");
const raw = { data: sample("edmonton.json"), meta: sample("edmonton-meta.json") };
const parsed = edmonton.parse(raw);
const byName = (name: string) => parsed.toilets.find((t) => t.name === name)!;

test.each(CASES)("hours %s: %j", (lang, text, answer) => {
  const want = expected(answer);
  const got = readHours(text, lang);
  expect(got.read).toBe(want.read);
  if (want.read === "read") {
    expect(actual(got)).toEqual(want.cells);
    expect(got.holidays).toBe(want.holidays);
  }
});

test("there are at least 25 distinct real strings", () => {
  expect(new Set(CASES.map((c) => c[1])).size).toBeGreaterThanOrEqual(25);
});

const ALL = "Mo-Su";
const YEAR = "Same hours year round";
const SEASONAL = "Seasonal variability hours";
const WINTER = "Winter closure";

/** Real (hours_of_operation, seasonal_variability_hours) pairs, answered by hand first. */
const ROWS: [string, string | null, string][] = [
  ["Park Hours - 5:00 - 23:00 daily", YEAR, `${ALL} 05:00-23:00`],
  ["Park Hours - 5:00 - 23:00 daily", SEASONAL, `${ALL} 05:00-23:00`],
  ["Park Hours - 05:00 - 23:00 daily", WINTER, "unread"],
  ["Mon-Friday 8:15-16:30 Closed Sat & Sun", YEAR, "Mo-Fr 08:15-16:30"],
  [
    "M-F 06:00-22:00, Sat 07:45-18:30, Sun 07:45-21:30 Closed Holidays",
    YEAR,
    "Mo-Fr 06:00-22:00; Sa 07:45-18:30; Su 07:45-21:30 |ph=shut",
  ],
  ["Daily 10:00 - 17:00. Hours may vary on holidays", SEASONAL, `${ALL} 10:00-17:00`],
  ["Mon-Fri 8:30-4:30", YEAR, "unread"],
  ["Mon-Sun 06:00 AM. to 10.00 PM. Hours may vary.", SEASONAL, `${ALL} 06:00-22:00`],
  ["Mon-Sun 06:00 AM. to 10.00 PM. Hours may vary.", WINTER, "unread"],
  ["6:00 to 22.00. Hours may vary.", YEAR, `${ALL} 06:00-22:00`],
  ["10:00-21:00", WINTER, "unread"],
  ["10:00-21:00", YEAR, `${ALL} 10:00-21:00`],
  ["9:00 to 21:00", SEASONAL, `${ALL} 09:00-21:00`],
  ["09:00 to 21:00 Daily in summer", "Winter Closure", "unread"],
  ["Summer: Mon-Sun 09:00 to 21:00. Closed during Winter", WINTER, "unread"],
  ["Summer only", WINTER, "unread"],
  ["Open 24/7.", YEAR, `${ALL} 00:00-24:00`],
  ["Temporary Closed", WINTER, "unread"],
  ["Pool entrance by payment only", WINTER, "unread"],
  [
    "Mon-Thur 06:00 to 21:30 Fri 06:00 to 24:00 Sat 06:00 to 18:30 & 22:00 to 24:00 Sun 08:00 to 20:00 (Currently closed for renovation)",
    YEAR,
    "unread",
  ],
  [
    "Mon-Fri 05:30-22:30 Sat 06:30-22:00 Sun 07:00-22:00",
    SEASONAL,
    "Mo-Fr 05:30-22:30; Sa 06:30-22:00; Su 07:00-22:00",
  ],
  ["Variable hours - Only open during ice bookings", SEASONAL, "unread"],
  [
    "Mon - Friday 09:00 to 21:00, Sat 09:00 to 18:00, Sun 10:00 to 17:00",
    YEAR,
    "Mo-Fr 09:00-21:00; Sa 09:00-18:00; Su 10:00-17:00",
  ],
  [
    "Mon-Sat 06:30-9:00 Sunday 06:30-18:00",
    SEASONAL,
    "Mo-Sa 06:30-09:00; Su 06:30-18:00",
  ],
  [
    "Mon-Friday 5:30-21:00\nSat - Sun 6:30-21:00",
    YEAR,
    "Mo-Fr 05:30-21:00; Sa-Su 06:30-21:00",
  ],
];

test.each(ROWS)("adapter hours %j (%s)", (text, seasonal, answer) => {
  const want = expected(answer);
  const got = edmontonHours(text, seasonal);
  expect(got.raw).toBe(text);
  expect(got.read).toBe(want.read);
  if (want.read === "read") {
    expect(actual(got)).toEqual(want.cells);
    expect(got.holidays).toBe(want.holidays);
  } else expect(got.seasons).toEqual([]);
});

test("nothing in the column is none", () => {
  expect(edmontonHours("", YEAR).read).toBe("none");
  expect(edmontonHours(null, null).read).toBe("none");
});

test("the sample parses and drops the row with longitude 3.0", () => {
  expect(parsed.changed).toBe("2026-11-30");
  expect(parsed.toilets).toHaveLength(29);
  expect(parsed.toilets.some((t) => t.name === "Victoria Park Pavilion")).toBe(false);
});

test("closed notices take a toilet out and keep the words", () => {
  const t = byName("ChinaTown");
  expect(t.working).toBe(false);
  expect(t.note).toBe("Temporary Closed");
  expect(byName("Eastglen Leisure Centre").working).toBe(false);
  expect(byName("Jasper Place Library").working).toBe(true);
});

test("paying at the door is not a public toilet", () => {
  expect(byName("Queen Elizabeth Outdoor Pool & Kinsmen Spray Park").access).toBe(
    "customers",
  );
  expect(byName("Jasper Place Library").access).toBe("public");
});

test("a website without a scheme gets one", () => {
  expect(byName("Jasper Place Library").link).toMatch(/^https?:\/\//);
});

test.each([
  ["Accessible Public Washrooms", true],
  ["The facility is fully accessible.  Washrooms are barrier free", true],
  ["Older building, poor accessibility", false],
  [
    "Washrooms are somewhat accessible but not barrier free.  The access is on gravel pathways.",
    null,
  ],
  ["Standard portable toilet", null],
  [null, null],
])("step-free from %j is %s", (note, want) => {
  expect(stepFreeOf(note)).toBe(want);
});

test("ids stay put and are unique", () => {
  expect(new Set(parsed.toilets.map((t) => t.id)).size).toBe(parsed.toilets.length);
  expect(byName("ChinaTown").id).toMatch(/^edm-chinatown-53\./);
});

test("Edmonton stops when the file loses a column", () => {
  const text = raw.data.replaceAll("hours_of_operation", "hours");
  expect(() => edmonton.parse({ ...raw, data: text })).toThrow("columns gone");
});
