import { expect, test } from "vitest";
import { readHours } from "../../data/lists/hours.ts";
import { CASES } from "./hours-cases.ts";
import { actual, expected } from "./notation.ts";

test("there are at least 200 real strings", () => {
  expect(CASES.length).toBeGreaterThanOrEqual(200);
});

test.each(CASES)("%s: %j", (lang, raw, answer) => {
  const want = expected(answer);
  const got = readHours(raw, lang);
  expect(got.raw).toBe(raw);
  expect(got.read).toBe(want.read);
  if (want.read !== "read") {
    expect(got.seasons).toEqual([]);
    return;
  }
  expect(actual(got)).toEqual(want.cells);
  expect(got.holidays).toBe(want.holidays);
  expect(got.seasons.every((s) => s.outside === (want.later ? "unsure" : "shut"))).toBe(
    true,
  );
});

test("nothing at all is none, not unread", () => {
  expect(readHours(null, "de")).toEqual({
    raw: null,
    read: "none",
    seasons: [],
    holidays: null,
  });
  expect(readHours("  ", "en").read).toBe("none");
});
