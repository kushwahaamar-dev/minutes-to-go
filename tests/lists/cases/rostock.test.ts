import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { rostock, rostockHours } from "../../../data/lists/cities/rostock.ts";
import { readHours } from "../../../data/lists/hours.ts";
import { state } from "../../../src/hours/index.ts";
import { list } from "../../helpers.ts";
import { actual, expected } from "../notation.ts";
import { CASES } from "./rostock.ts";

const sample = (name: string) =>
  readFileSync(join(import.meta.dirname, "..", "samples", name), "utf8");
const meta = () => sample("rostock-meta.json");

test("there are at least 25 distinct real Rostock strings", () => {
  expect(new Set(CASES.map((c) => c[1])).size).toBeGreaterThanOrEqual(25);
});

test.each(CASES)("%s: %j", (lang, raw, answer) => {
  const want = expected(answer);
  const got = readHours(rostockHours(raw), lang);
  expect(got.read).toBe(want.read);
  if (want.read !== "read") {
    expect(got.seasons).toEqual([]);
    return;
  }
  expect(actual(got)).toEqual(want.cells);
  expect(got.holidays).toBe(want.holidays);
});

test("rostockHours tidies spaces and turns the one unread wording into one the reader knows", () => {
  expect(rostockHours("24/7 saisonal von Mai bis Oktober")).toBe("Mai-Oktober: 24/7");
  expect(rostockHours("Mo-Sa  08:00 -\n20:00")).toBe("Mo-Sa 08:00 - 20:00");
  expect(rostockHours("   ")).toBeNull();
  expect(rostockHours(null)).toBeNull();
});

test("the sample parses: every entry is on the list, public, with hours as written", () => {
  const { toilets, changed } = rostock.parse({
    data: sample("rostock.json"),
    meta: meta(),
  });
  expect(changed).toBe("2026-07-21");
  // 64 entries; three TC-Anlage share one point and one text and count once.
  expect(toilets).toHaveLength(62);
  expect(toilets.every((t) => t.from === "list" && t.access === "public")).toBe(true);
  expect(toilets.every((t) => !t.urinalOnly && t.touched === null)).toBe(true);
  const by = (uuid: string) => toilets.find((t) => t.id === `hro-${uuid}`)!;

  const summer = by("6ed566dc-1356-11e5-bcd7-0050569b7e95");
  expect(summer.name).toBe("Toilette (TC-Anlage)");
  expect(summer.hours.read).toBe("read");
  const live = (h: typeof summer.hours) =>
    h.seasons.filter((x) => x.week.some((d) => d.length > 0));
  expect(live(summer.hours)).toHaveLength(1);
  expect(live(summer.hours)[0]!.from).toBe("06-01");
  // The list says nothing about the other months: not known, never shut.
  const rest = summer.hours.seasons.filter((x) => !live(summer.hours).includes(x));
  expect(rest.length).toBeGreaterThan(0);
  expect(rest.every((x) => x.outside === "unsure")).toBe(true);
  const at = (date: string) => state(summer, { date, minute: 14 * 60 }, list("rostock"));
  expect(at("2026-12-23")).toBe("unsure");
  expect(at("2027-07-14")).toBe("open");
  expect(summer.stepFree).toBeNull();
  expect(summer.baby).toBe(false);

  const accessible = by("6f1c1078-1356-11e5-bcec-0050569b7e95");
  expect(accessible.stepFree).toBe(true);
  expect(live(accessible.hours)).toHaveLength(2);

  expect(toilets.filter((t) => t.hours.read === "none")).toHaveLength(11);
  expect(toilets.filter((t) => t.hours.read === "unread")).toHaveLength(3);
  expect(toilets.filter((t) => t.hours.read === "read")).toHaveLength(48);
  // The city's own words stay on the card, even where the reader was given a tidied form.
  const seasonal = toilets.filter(
    (t) => t.hours.raw === "24/7 saisonal von Mai bis Oktober",
  );
  expect(seasonal).toHaveLength(3);
  expect(seasonal.every((t) => t.hours.read === "read")).toBe(true);
  expect(toilets[0]!.lat).toBeCloseTo(54.0875438, 6);
  expect(toilets[0]!.lon).toBeCloseTo(12.1362914, 6);
});

test("a point outside Rostock is left out, not corrected", () => {
  const data = sample("rostock.json").replace(
    "12.1362914, 54.0875438",
    "121.362914, 54.0875438",
  );
  expect(rostock.parse({ data, meta: meta() }).toilets).toHaveLength(61);
});

test("an entry that says it is out of order is not working", () => {
  const data = sample("rostock.json").replace(
    '"oeffnungszeiten": "Mo-Sa 07:00-21:00; So 11:00-21:00"',
    '"oeffnungszeiten": "außer Betrieb"',
  );
  const t = rostock.parse({ data, meta: meta() }).toilets[0]!;
  expect(t.working).toBe(false);
  expect(t.note).toBe("außer Betrieb");
});

test("Rostock stops when the file loses a column", () => {
  const data = sample("rostock.json").replaceAll("oeffnungszeiten", "zeiten");
  expect(() => rostock.parse({ data, meta: meta() })).toThrow("columns gone");
});
