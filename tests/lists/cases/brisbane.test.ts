import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { SUNRISE, SUNSET } from "../../../src/core/types.ts";
import { brisbane, brisbaneHours } from "../../../data/lists/cities/brisbane.ts";
import { readHours } from "../../../data/lists/hours.ts";
import { actual, expected } from "../notation.ts";
import { CASES } from "./brisbane.ts";

const sample = (name: string) =>
  readFileSync(join(import.meta.dirname, "..", "samples", name), "utf8");
const raw = { data: sample("brisbane.json"), meta: sample("brisbane-meta.json") };
const parsed = brisbane.parse(raw);
const byId = (id: string) => parsed.toilets.find((t) => t.id === id)!;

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

test("the sample parses, with the day the council processed it", () => {
  expect(parsed.changed).toBe("2026-12-25");
  expect(parsed.toilets).toHaveLength(20);
});

test("a closed station is not working and says why", () => {
  const t = byId("bne-4577");
  expect(t.working).toBe(false);
  expect(t.note).toBe("Currently closed. Closed temporarily for construction");
});

test("an out of order note takes a toilet out", () => {
  expect(byId("bne-55279").working).toBe(false);
});

test("daylight hours are read as sunrise to sunset, variable hours stay unread", () => {
  expect(byId("bne-16087").hours.read).toBe("read");
  expect(byId("bne-16087").hours.seasons[0]!.week[2]).toEqual([[SUNRISE, SUNSET]]);
  expect(byId("bne-18079").hours.read).toBe("unread");
});

test("a toilet behind a key or at a food outlet is not public", () => {
  expect(byId("bne-59881").access).toBe("ask");
  expect(byId("bne-44771").access).toBe("ask");
  expect(byId("bne-16143").access).toBe("public");
});

test("closed on public holidays is read, a list of named days is not", () => {
  expect(byId("bne-17917").hours.holidays).toBe("shut");
  expect(byId("bne-17897").hours.holidays).toBeNull();
});

test("a station runs past midnight, a shopping centre does not", () => {
  const train = brisbaneHours(
    "OPEN: Fri 4:45am-2am, Mon-Thu 4:45am-1am",
    null,
    "Train station",
  );
  expect(train.read).toBe("read");
  const centre = byId("bne-19891");
  expect(centre.name).toBe("Indooroopilly Shopping Centre");
  expect(centre.hours.raw).toBe(
    "OPEN: Mon-Wed,Fri 9am-5:30am, Thu 9am-9pm, Sat 9am-5pm, Sun 10am-4pm",
  );
  expect(centre.hours.read).toBe("unread");
});

test("price and baby change come from the list's flags", () => {
  const t = byId("bne-16143");
  expect([t.free, t.stepFree, t.baby]).toEqual([true, true, false]);
  expect(byId("bne-59881").free).toBe(false);
});

test("Brisbane stops when the file loses a column", () => {
  const text = raw.data.replaceAll('"openinghours"', '"hours"');
  expect(() => brisbane.parse({ ...raw, data: text })).toThrow("columns gone");
});
