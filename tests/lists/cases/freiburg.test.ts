import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { freiburg, freiburgHours } from "../../../data/lists/cities/freiburg.ts";
import { actual, expected } from "../notation.ts";
import { CASES, INVENTED } from "./freiburg.ts";

const sample = (name: string) =>
  readFileSync(join(import.meta.dirname, "..", "samples", name), "utf8");
const meta = () => sample("freiburg-meta.json");

const hoursOf = (row: string) => {
  const [open, close, note] = row.split("|").map((s) => s.trim() || null);
  return freiburgHours(open ?? null, close ?? null, note ?? null);
};

test("the cases are the 15 real rows of the list: seven different combinations", () => {
  expect(CASES).toHaveLength(15);
  expect(new Set(CASES.map((c) => c[1])).size).toBe(7);
});

test.each([...CASES, ...INVENTED])("%s: %j", (_lang, row, answer) => {
  const want = expected(answer);
  const got = hoursOf(row);
  expect(got.read).toBe(want.read);
  if (want.read !== "read") {
    expect(got.seasons).toEqual([]);
    return;
  }
  expect(actual(got)).toEqual(want.cells);
  expect(got.holidays).toBe(want.holidays);
});

test("the seasonal toilet runs from 15 May to 15 October, both days included", () => {
  const h = freiburgHours("10:00", "21:00", "15.05. - 15.10.");
  expect(h.seasons).toHaveLength(2);
  expect(h.seasons[0]!.from).toBe("05-15");
  expect(h.seasons[0]!.to).toBe("10-15");
  // The list says nothing about 16 October to 14 May: not known, never shut.
  expect(h.seasons[1]).toMatchObject({ from: "10-16", to: "05-14", outside: "unsure" });
  expect(h.seasons[1]!.week.every((d) => d.length === 0)).toBe(true);
  expect(h.raw).toBe("10:00-21:00, 15.05. - 15.10.");
});

test("the sample parses: 15 public toilets, hours as given, the date the owner gives", () => {
  const { toilets, changed } = freiburg.parse({
    data: sample("freiburg.json"),
    meta: meta(),
  });
  expect(changed).toBe("2026-07-02");
  expect(toilets).toHaveLength(15);
  expect(toilets.every((t) => t.from === "list" && t.access === "public")).toBe(true);
  expect(toilets.every((t) => t.working && !t.urinalOnly && t.touched === null)).toBe(
    true,
  );
  expect(toilets.every((t) => t.hours.read === "read")).toBe(true);
  const by = (id: number) => toilets.find((t) => t.id === `freiburg-${id}`)!;
  const tower = by(1);
  expect(tower.name).toBe("Turmstraße");
  expect(tower.where).toBe("Turmstraße 26");
  expect(tower.stepFree).toBe(true);
  expect(tower.lat).toBeCloseTo(47.9967645, 5);
  expect(tower.lon).toBeCloseTo(7.8475765, 5);
  expect(by(2).stepFree).toBeNull();
  expect(by(11).hours.seasons[0]!.from).toBe("05-15");
});

test("a point outside Freiburg is left out, not corrected", () => {
  const data = sample("freiburg.json").replace("7.847576547973948", "78.47576547973948");
  expect(freiburg.parse({ data, meta: meta() }).toilets).toHaveLength(14);
});

test("Freiburg stops when the file loses a column", () => {
  const data = sample("freiburg.json").replaceAll("schliesst", "ende");
  expect(() => freiburg.parse({ data, meta: meta() })).toThrow("columns gone");
});
