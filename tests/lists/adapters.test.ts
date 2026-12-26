import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { hongkong } from "../../data/lists/cities/hongkong.ts";
import { lyonHours } from "../../data/lists/cities/lyon.ts";
import { newyork } from "../../data/lists/cities/newyork.ts";
import { viennaHours } from "../../data/lists/cities/vienna.ts";
import { mergeTwins } from "../../data/lists/common.ts";
import { readHours } from "../../data/lists/hours.ts";
import { state } from "../../src/hours/index.ts";
import type { Toilet } from "../../src/core/types.ts";
import { list, toilet } from "../helpers.ts";

const sample = (name: string) =>
  readFileSync(join(import.meta.dirname, "samples", name), "utf8");

test("Hong Kong keeps only toilets, reads 24 hours, and closes a suspended one", () => {
  const { toilets, changed } = hongkong.parse({ data: sample("hongkong.xml") });
  expect(changed).toBe("2026-12-18");
  expect(toilets.map((t) => [t.id, t.working, t.hours.read])).toEqual([
    ["hk-1", false, "read"],
    ["hk-7", true, "read"],
    ["hk-1443", true, "none"],
  ]);
  expect(toilets[0]!.name).toBe("Wa Hing Lane Public Toilet & Bathhouse");
  expect(toilets[1]!.hours.seasons[0]!.week[2]).toEqual([[0, 1440]]);
});

test("Hong Kong stops when the file loses a column", () => {
  const xml = sample("hongkong.xml").replaceAll("openHr_e", "hours");
  expect(() => hongkong.parse({ data: xml })).toThrow("columns gone");
});

test("Lyon schema.org hours run past midnight", () => {
  const h = lyonHours([
    { opens: "06:00", closes: "02:00", dayOfWeek: ["http://schema.org/Friday"] },
  ]);
  expect(h.seasons[0]!.week[4]).toEqual([[360, 1560]]);
  expect(lyonHours(null).read).toBe("none");
});

function hongKong(name: string, remarks: string) {
  const xml = `<DATA><generation_date>2026-12-18</generation_date><fehd_service_locations><map><mapID>1</mapID><map_type>toilet</map_type><name_e>${name}</name_e><address_e>x</address_e><openHr_e>24 hours</openHr_e><map_coordinate>22.3,114.2</map_coordinate><updateDate>2026-01-01 10:00:00</updateDate><remarks_e>${remarks}</remarks_e></map></fehd_service_locations></DATA>`;
  return hongkong.parse({ data: xml }).toilets[0]!;
}

test.each([
  ["Suspension Period: Until Further Notice", false, "read"],
  ["Suspended on 5 March 2025 until further notice", false, "read"],
  [
    "Male Main Toilet Suspension Period: 1 November 2026 - until further notice",
    false,
    "read",
  ],
  ["Suspension Period: 15 June 2026 - 8 December 2026", true, "read"],
  ["Suspension Period: 15 June 2026 - 31 December 2026", false, "read"],
  ["Suspension Period: From 30 December 2026", true, "unread"],
  [
    "The public toilet will be permanently closed with effect from 31.12.2026",
    true,
    "unread",
  ],
  [
    "The public toilet will be permanently closed with effect from 1.12.2026",
    false,
    "read",
  ],
  ["N/A", true, "read"],
])("Hong Kong note %j: working %s, hours %s", (remarks, working, read) => {
  const t = hongKong("Some Public Toilet", remarks);
  expect([t.working, t.hours.read]).toEqual([working, read]);
});

test("Hong Kong names a urinal a urinal", () => {
  expect(hongKong("Kimberley Road Urinal Toilet", "N/A").urinalOnly).toBe(true);
  expect(hongKong("Kimberley Road Public Toilet", "N/A").urinalOnly).toBe(false);
});

const viennaOf = (hours: string, limit: string) =>
  viennaHours({ OEFFNUNGSZEIT: hours, EINSCHRAENKUNGEN: limit, PERSONALBETREUUNG: null });

test("Vienna: a bare Wintersperre is open in summer, shut in midwinter, unsure between", () => {
  const h = viennaOf("00:00-24:00 Uhr", "Wintersperre");
  const at = (date: string) => state(toilet(h), { date, minute: 720 }, list("vienna"));
  expect(at("2027-07-15")).toBe("open");
  expect(at("2027-01-15")).toBe("shut");
  for (const date of [
    "2027-03-01",
    "2027-04-01",
    "2027-05-31",
    "2027-09-01",
    "2027-10-31",
    "2027-11-30",
  ])
    expect(at(date)).toBe("unsure");
});

test("Vienna: 'Sonn- und Feiertag geschlossen' shuts Sundays too", () => {
  const h = viennaOf("00:00-24:00 Uhr", "Sonn- und Feiertag geschlossen");
  const at = (date: string) => state(toilet(h), { date, minute: 720 }, list("vienna"));
  expect(at("2026-12-23")).toBe("open");
  expect(at("2026-12-20")).toBe("shut");
  expect(h.holidays).toBe("shut");
});

test("New York: other words for a key or for staff let in are still a key", () => {
  const row = (note: string) => ({
    facility_name: "A",
    latitude: "40.7",
    longitude: "-74",
    status: "Operational",
    location_type: "Park",
    open: "Yes",
    accessibility: "Fully Accessible",
    changing_stations: "No",
    hours_of_operation: "9am-5pm",
    additional_notes: note,
  });
  const parse = (notes: string[]) =>
    newyork
      .parse({
        data: JSON.stringify(notes.map(row)),
        meta: "{}",
      })
      .toilets.map((t) => t.access);
  expect(
    parse([
      "Yes, a key is needed to enter",
      "A key is required to open the restroom door.",
      "Each restroom is accessible by key.",
      "Security will grant access to restrooms.",
      "Free to use",
    ]),
  ).toEqual(["ask", "ask", "ask", "ask", "public"]);
});

test("two twins at one spot are one toilet, and the one with readable hours stays", () => {
  const t = (id: string, hours: string | null) =>
    ({
      id,
      name: "La Garde",
      lat: 45.7,
      lon: 4.8,
      hours: readHours(hours, "fr"),
    }) as Toilet;
  const out = mergeTwins([t("a", null), t("b", "05:00-22:00"), t("c", null)]);
  expect(out.map((x) => x.id)).toEqual(["b"]);
  const far = { ...t("d", null), lat: 45.8 };
  expect(mergeTwins([t("a", null), far]).map((x) => x.id)).toEqual(["a", "d"]);
});
