import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import {
  cleanHours,
  cologne,
  cologneCodes,
  cologneKind,
} from "../../../data/lists/cities/cologne.ts";
import { readHours } from "../../../data/lists/hours.ts";
import { actual, expected } from "../notation.ts";
import { CASES } from "./cologne.ts";

const sample = (name: string) =>
  readFileSync(join(import.meta.dirname, "..", "samples", name), "utf8");

test("there are at least 25 real Cologne strings", () => {
  expect(CASES.length).toBeGreaterThanOrEqual(25);
});

test.each(CASES)("%s: %j", (lang, raw, answer) => {
  const want = expected(answer);
  const got = readHours(raw, lang);
  expect(got.read).toBe(want.read);
  if (want.read !== "read") {
    expect(got.seasons).toEqual([]);
    return;
  }
  expect(actual(got)).toEqual(want.cells);
  expect(got.holidays).toBe(want.holidays);
});

test("cleanHours turns the list's HTML into plain lines", () => {
  expect(cleanHours("Mo, Mi, Fr: 7.30 - 12.00 Uhr<br>Di: 9.30 - 18.00 Uhr")).toBe(
    "Mo, Mi, Fr: 7.30 - 12.00 Uhr\nDi: 9.30 - 18.00 Uhr",
  );
  expect(cleanHours("Mo - So: Durchgehend geöffnet!")).toBe(
    "Mo - So: Durchgehend geöffnet",
  );
  expect(
    cleanHours(
      "Mi – Do: \u00a0\u00a0\u00a0 12:00 bis 20:00\t\nFr – Sa: 12:00 bis 23:00\t\n",
    ),
  ).toBe("Mi – Do: 12:00 bis 20:00\nFr – Sa: 12:00 bis 23:00");
  expect(cleanHours("")).toBeNull();
  expect(cleanHours(undefined)).toBeNull();
});

test("the infrastructure codes are the eleven the list documents", () => {
  expect([...cologneCodes("1,2,3,4,5,9,10")]).toEqual([1, 2, 3, 4, 5, 9, 10]);
  expect(cologneCodes("").size).toBe(0);
  expect(() => cologneCodes("12")).toThrow("unknown code");
  expect(() => cologneKind("Kiosk")).toThrow("unknown type");
});

test("the sample parses: partner cafes ask, a urinal is only a urinal, out of order is out", () => {
  const { toilets, changed } = cologne.parse({
    data: sample("cologne.xml"),
    page: sample("cologne-meta.html"),
  });
  expect(changed).toBe("2025-11-27");
  const by = (uid: string) => toilets.find((t) => t.id === `cologne-${uid}`)!;
  expect(toilets).toHaveLength(14);

  const shs = by("1004118");
  expect(shs.kind).toBe("street");
  expect(shs.free).toBe(true);
  expect(shs.hours.read).toBe("read");
  expect(shs.hours.seasons[0]!.week[2]).toEqual([[0, 1440]]);
  expect(shs.lat).toBeCloseTo(50.939855, 5);
  expect(shs.lon).toBeCloseTo(6.95539, 5);

  const urinal = by("1003031");
  expect(urinal.urinalOnly).toBe(true);

  const closed = by("1002735");
  expect(closed.working).toBe(false);
  expect(closed.note).toBe("außer Betrieb");
  expect(closed.hours.read).toBe("unread");

  const happy = by("1003966");
  expect(happy.access).toBe("ask");
  expect(happy.hours.read).toBe("none");

  const mobile = by("1004315");
  expect(mobile.urinalOnly).toBe(false);
  expect(mobile.stepFree).toBe(true);
  expect(mobile.kind).toBe("park");

  const paid = toilets.find((t) => t.free === false)!;
  expect(paid.price).toBe("0.50 EUR");

  const cemetery = toilets.find((t) => t.kind === "cemetery")!;
  expect(cemetery.hours.read).toBe("unread");
  expect(toilets.every((t) => t.from === "list" && t.touched === null)).toBe(true);
});

test("a point outside the city is left out, not corrected", () => {
  const xml = sample("cologne.xml").replace("6.955390", "6955390");
  const { toilets } = cologne.parse({ data: xml });
  expect(toilets).toHaveLength(13);
  expect(toilets.some((t) => t.id === "cologne-1004118")).toBe(false);
});

test("Cologne stops when the file loses a column", () => {
  const xml = sample("cologne.xml").replaceAll("opening>", "hours>");
  expect(() => cologne.parse({ data: xml })).toThrow("columns gone");
});
