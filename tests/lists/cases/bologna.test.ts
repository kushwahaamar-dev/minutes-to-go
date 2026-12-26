import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { bologna, bolognaHours } from "../../../data/lists/cities/bologna.ts";
import { actual, expected } from "../notation.ts";
import { CASES } from "./bologna.ts";

const sample = (name: string) =>
  readFileSync(join(import.meta.dirname, "..", "samples", name), "utf8");
const raw = () => ({ data: sample("bologna.json"), meta: sample("bologna-meta.json") });

test("every distinct hours string of the list is a case", () => {
  const rows = JSON.parse(raw().data) as { orari: string }[];
  expect([...new Set(rows.map((r) => r.orari))].sort()).toEqual(
    CASES.map((c) => c[1]).sort(),
  );
});

test.each(CASES)("%s: %j", (_lang, text, answer) => {
  const want = expected(answer);
  const got = bolognaHours(text);
  expect(got.raw).toBe(text);
  expect(got.read).toBe(want.read);
  if (want.read !== "read") {
    expect(got.seasons).toEqual([]);
    return;
  }
  expect(actual(got)).toEqual(want.cells);
  expect(got.holidays).toBe(want.holidays);
  expect(got.seasons.every((s) => s.outside === "shut")).toBe(true);
});

/** geo_id, hours read, urinal only, free, access: written from the list before the adapter ran. */
const ROWS: [string, "read" | "unread", boolean, boolean | null, string][] = [
  ["1", "unread", false, false, "public"],
  ["2", "read", false, true, "public"],
  ["3", "read", false, false, "public"],
  ["4", "read", false, false, "public"],
  ["5", "unread", false, false, "public"],
  ["6", "unread", false, true, "public"],
  ["7", "read", false, null, "public"],
  ["8", "unread", false, false, "public"],
  ["9", "read", false, false, "public"],
  ["10", "unread", false, true, "public"],
  ["11", "unread", false, true, "public"],
  ["12", "unread", false, true, "public"],
  ["13", "read", false, false, "public"],
  ["14", "read", false, true, "public"],
  ["15", "read", false, true, "public"],
  ["16", "read", false, false, "public"],
  ["17", "read", false, true, "public"],
  ["18", "read", true, true, "public"],
  ["19", "read", true, true, "public"],
  ["20", "read", true, true, "public"],
  ["21", "read", true, true, "public"],
  ["22", "read", true, true, "public"],
  ["24", "read", true, true, "public"],
  ["25", "read", true, true, "public"],
  ["26", "read", true, true, "public"],
  ["27", "read", true, true, "public"],
  ["28", "read", true, true, "public"],
  ["29", "read", true, true, "public"],
  ["30", "read", true, true, "public"],
  ["31", "read", true, true, "public"],
  ["32", "read", false, true, "public"],
  ["33", "unread", false, true, "public"],
  ["34", "unread", false, true, "ask"],
  ["35", "read", false, true, "public"],
];

test("there are at least 25 real rows", () => {
  expect(ROWS.length).toBeGreaterThanOrEqual(25);
});

test.each(ROWS)(
  "row %s: hours %s, urinal %s, free %s, access %s",
  (id, read, urinal, free, access) => {
    const t = bologna.parse(raw()).toilets.find((x) => x.id === `bo-${id}`)!;
    expect([t.hours.read, t.urinalOnly, t.free, t.access, t.working]).toEqual([
      read,
      urinal,
      free,
      access,
      true,
    ]);
  },
);

test("the sample parses: date, prices, step-free, links", () => {
  const { toilets, changed } = bologna.parse(raw());
  expect(changed).toBe("2026-12-09");
  expect(toilets).toHaveLength(34);
  const by = (id: string) => toilets.find((t) => t.id === `bo-${id}`)!;
  expect(by("13")).toMatchObject({
    price: "50 centesimi",
    stepFree: false,
    kind: "building",
  });
  expect(by("7").price).toMatch(/gratuito dalle 20 alle 6/);
  // the accessible toilet there is "temporaneamente chiuso", so the SI is not repeated
  expect(by("7").stepFree).toBeNull();
  expect(by("3")).toMatchObject({
    kind: "station",
    link: "https://www.rfi.it/it/stazioni/bologna-centrale.html",
  });
  expect(by("14").link).toBeNull();
  expect(by("10").kind).toBe("cemetery");
  expect(by("18")).toMatchObject({ kind: "street", stepFree: false });
});

test("Bologna stops when the list loses a column", () => {
  expect(() =>
    bologna.parse({ ...raw(), data: raw().data.replaceAll('"orari"', '"hours"') }),
  ).toThrow("columns gone");
});

test("a value the list did not use before is null, not a guess", () => {
  const rows = JSON.parse(raw().data);
  rows[0].costo = "con abbonamento";
  rows[0].accessibile = "FORSE";
  const t = bologna.parse({ ...raw(), data: JSON.stringify(rows) }).toilets[0]!;
  expect([t.free, t.price, t.stepFree]).toEqual([null, null, null]);
});
