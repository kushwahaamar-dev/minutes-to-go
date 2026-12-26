import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import {
  sanfrancisco,
  sanFranciscoHours,
  sanFranciscoName,
} from "../../../data/lists/cities/sanfrancisco.ts";
import { actual, expected } from "../notation.ts";
import { ROWS } from "./sanfrancisco.ts";

const sample = (name: string) =>
  readFileSync(join(import.meta.dirname, "..", "samples", name), "utf8");
const raw = () => ({
  data: sample("sanfrancisco.json"),
  meta: sample("sanfrancisco-meta.json"),
});

test("there are at least 25 real rows", () => {
  expect(ROWS.length).toBeGreaterThanOrEqual(25);
});

test.each(ROWS)("hours %j to %j on %j: %s (%s)", (open, close, days, answer) => {
  const want = expected(answer);
  const got = sanFranciscoHours(open, close, days);
  expect(got.read).toBe(want.read);
  if (want.read !== "read") {
    expect(got.seasons).toEqual([]);
    return;
  }
  expect(actual(got)).toEqual(want.cells);
  expect(got.holidays).toBe(want.holidays);
  expect(got.seasons.every((s) => s.outside === "shut")).toBe(true);
});

test("hours that cannot be a day are unread, not guessed", () => {
  expect(sanFranciscoHours("25:00:00", "26:00:00", "Daily").read).toBe("unread");
  expect(sanFranciscoHours("08:00:00", "08:00:00", "Daily").read).toBe("unread");
  expect(sanFranciscoHours("08:00:00", "20:00:00", "Saturdays").read).toBe("unread");
});

test("the sample parses: toilets only, access and working as the list says", () => {
  const { toilets, changed } = sanfrancisco.parse(raw());
  expect(changed).toBe("2026-12-01");
  const rows = JSON.parse(raw().data) as { resource_type: string }[];
  expect(toilets).toHaveLength(
    rows.filter((r) => r.resource_type !== "drinking_water").length,
  );
  const byName = (n: string) => toilets.find((t) => t.name.includes(n))!;
  expect(byName("Pier 70")).toMatchObject({
    access: "ask",
    working: true,
    kind: "other",
  });
  expect(byName("Pier 70").touched).toBe("2024-10-04");
  expect(byName("Crane Cove")).toMatchObject({ working: false, note: "Out of service" });
  expect(byName("Embarcadero Pit Stop")).toMatchObject({
    access: "public",
    kind: "street",
  });
  expect(byName("Shipwright's")).toMatchObject({
    kind: "park",
    name: "900 Innes: Shipwright's Cottage",
  });
  expect(new Set(toilets.map((t) => t.id)).size).toBe(toilets.length);
});

test("a name that already holds the park is left alone", () => {
  expect(
    sanFranciscoName("Crocker Amazon Playground Restroom", "Crocker Amazon Playground"),
  ).toBe("Crocker Amazon Playground Restroom");
  expect(sanFranciscoName("Restrooms", undefined)).toBe("Restrooms");
});

test("San Francisco stops when the list loses a column", () => {
  const data = sample("sanfrancisco.json").replaceAll(
    "public_access_hours_close",
    "close",
  );
  expect(() => sanfrancisco.parse({ data, meta: raw().meta })).toThrow("columns gone");
});

test("San Francisco stops on a kind of row or access it has not met", () => {
  const rows = JSON.parse(sample("sanfrancisco.json")) as Record<string, string>[];
  const odd = (patch: Record<string, string>) =>
    JSON.stringify(rows.map((r, i) => (i === 0 ? { ...r, ...patch } : r)));
  expect(() =>
    sanfrancisco.parse({ data: odd({ resource_type: "urinal" }), meta: raw().meta }),
  ).toThrow("new");
  expect(() =>
    sanfrancisco.parse({ data: odd({ access: "key" }), meta: raw().meta }),
  ).toThrow("new");
});
