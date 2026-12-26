import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { amsterdam, amsterdamHours } from "../../../data/lists/cities/amsterdam.ts";
import { actual, expected } from "../notation.ts";
import { CASES } from "./amsterdam.ts";

const sample = readFileSync(
  join(import.meta.dirname, "..", "samples", "amsterdam.geojson"),
  "utf8",
);

test("there are at least 25 real strings", () => {
  expect(new Set(CASES.map((c) => c[1])).size).toBeGreaterThanOrEqual(25);
});

test.each(CASES)("%s: %j", (_lang, raw, answer) => {
  const want = expected(answer);
  const got = amsterdamHours(raw);
  expect(got.raw).toBe(raw.trim() || null);
  expect(got.read).toBe(want.read);
  if (want.read !== "read") {
    expect(got.seasons).toEqual([]);
    return;
  }
  expect(actual(got)).toEqual(want.cells);
  expect(got.holidays).toBe(want.holidays);
});

test("the sample parses: urinals are urinals, garages are customers, no position is dropped", () => {
  const { toilets, changed } = amsterdam.parse({ data: sample });
  expect(changed).toBeNull();
  expect(toilets).toHaveLength(31);
  const byId = new Map(toilets.map((t) => [t.id, t]));
  expect(byId.get("ams-1")).toMatchObject({
    urinalOnly: true,
    access: "public",
    free: true,
    hours: { read: "read" },
  });
  expect(byId.get("ams-2")).toMatchObject({
    urinalOnly: false,
    stepFree: true,
    free: false,
    price: "0.50 EUR",
  });
  expect(byId.get("ams-67")).toMatchObject({ access: "customers", urinalOnly: false });
  expect(byId.get("ams-291")).toMatchObject({ access: "ask", baby: true });
  expect(byId.get("ams-100")!.hours.read).toBe("read");
  expect(toilets.every((t) => t.working && t.lon > 4.7 && t.lat > 52.2)).toBe(true);
});

test("a vanished column throws, and so does a code nobody documented", () => {
  expect(() =>
    amsterdam.parse({ data: sample.replaceAll("Openingstijden", "Tijden") }),
  ).toThrow("columns gone");
  expect(() => amsterdam.parse({ data: sample.replaceAll('"KRUL"', '"NIEUW"') })).toThrow(
    "unknown SELECTIE",
  );
});
