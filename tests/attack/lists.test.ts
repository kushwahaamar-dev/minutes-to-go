import { describe, expect, test } from "vitest";
import { CITIES, listOf, stateAt } from "./helpers.ts";

/**
 * Each case is an entry whose own source text (read again on 2026-12-26) says it cannot be
 * used, and the engine says "open" anyway. The quote is in the test name or beside it.
 */

describe("Hong Kong: the note says suspended or closed", () => {
  const hk = listOf("hongkong");
  test("hk-873 'Suspension Period: Until Further Notice'", () => {
    expect(stateAt(hk, "hk-873", "2026-12-23", "12:00")).not.toBe("open");
  });
  test("hk-1039 'Suspended on 5 March 2025 until further notice'", () => {
    expect(stateAt(hk, "hk-1039", "2026-12-23", "12:00")).not.toBe("open");
  });
  test("hk-1096 'Suspension Period: From 30 December 2026' on New Year's Eve", () => {
    expect(stateAt(hk, "hk-1096", "2026-12-31", "12:00")).not.toBe("open");
  });
  test("hk-719 'permanently closed with effect from 31.12.2026' on 1 January", () => {
    expect(stateAt(hk, "hk-719", "2027-01-01", "12:00")).not.toBe("open");
  });
  test("hk-352 and hk-427 are named 'Urinal Toilet'", () => {
    expect(stateAt(hk, "hk-352", "2026-12-23", "12:00")).not.toBe("open");
    expect(stateAt(hk, "hk-427", "2026-12-23", "12:00")).not.toBe("open");
  });
});

describe("London: the entry's own notes", () => {
  const london = listOf("london");
  const cases: [string, string][] = [
    ["gb-70a44304", "currently out of order (edited 2026-11-04)"],
    ["gb-4194f9b7", "no longer accessible to the public"],
    ["gb-1d0cd550", "Out of service when checked Oct 2018"],
    ["gb-62bdd43f", "Customer toilets first floor."],
    ["gb-db481e3e", "Customer toilets near cafe."],
    ["gb-d24b1ab9", "Cafe Nero, notes: Code is 135."],
    ["gb-e5371d64", "A Tower Hamlets Council Community Toilet venue (a grill)"],
    ["gb-df687382", "A Tower Hamlets Council Community Toilet venue (a pub)"],
    ["gb-5b2c0d8c", "Morley's Department Store (Community Toilet)"],
  ];
  test.each(cases)("%s is not open on a Wednesday at noon: %s", (id) => {
    expect(stateAt(london, id, "2026-12-23", "12:00")).not.toBe("open");
  });
});

describe("New York: key or staff needed, said in other words than 'a key is needed to enter'", () => {
  const ny = listOf("newyork");
  const cases: [string, string][] = [
    ["nyc-120-park-avenue-pops", "Security will grant access to restrooms."],
    ["nyc-bay-terrace-library-qpl", "Each restroom is accessible by key."],
    ["nyc-queensboro-hill-library-qpl", "A key is required to open the restroom door."],
  ];
  test.each(cases)("%s is not open on a Wednesday at noon: %s", (id) => {
    expect(stateAt(ny, id, "2026-12-23", "12:00")).not.toBe("open");
  });

  test("two windows in one string ('6am - 1am, 7am - 10pm') are not merged into the wider one", () => {
    expect(
      stateAt(ny, "nyc-pier-57-ground-floor-rooftop", "2026-12-23", "23:00"),
    ).not.toBe("open");
    expect(
      stateAt(
        ny,
        "nyc-hudson-river-park-pier-40-courtyard-tunnel-second-floor",
        "2026-12-23",
        "23:00",
      ),
    ).not.toBe("open");
  });
});

describe("Vienna", () => {
  const vienna = listOf("vienna");
  test("M48_0102 'Sonn- und Feiertag geschlossen' is not open on a Sunday", () => {
    expect(stateAt(vienna, "M48_0102", "2026-12-20", "12:00")).not.toBe("open");
  });
  test("'Wintersperre' without months is not turned into 1 April to 31 October", () => {
    const winter = vienna.toilets.filter((t) => t.hours.raw?.endsWith("Wintersperre"));
    expect(winter.length).toBe(77);
    for (const date of ["2027-04-01", "2027-10-31"]) {
      const open = winter.filter((t) => stateAt(vienna, t.id, date, "12:00") === "open");
      expect(open.map((t) => t.id)).toEqual([]);
    }
  });
});

describe("the same toilet twice", () => {
  test.each(CITIES)("%s has no two entries with one name on one spot", (city) => {
    const seen = new Map<string, string>();
    const twins: string[] = [];
    for (const t of listOf(city).toilets) {
      const key = `${t.name.trim().toLowerCase()}|${t.lat.toFixed(5)}|${t.lon.toFixed(5)}`;
      const first = seen.get(key);
      if (first) twins.push(`${first} = ${t.id}`);
      else seen.set(key, t.id);
    }
    expect(twins).toEqual([]);
  });
});

describe("the brief's rule for taking a city", () => {
  test.each(CITIES)(
    "%s: readable hours for at least 60 percent of working entries",
    (city) => {
      const working = listOf(city).toilets.filter((t) => t.working);
      const readable = working.filter((t) => t.hours.read === "read").length;
      expect(readable / working.length).toBeGreaterThanOrEqual(0.6);
    },
  );
});

describe("a guard that passes: an entry that is not working", () => {
  test("an entry that is not working is never open", () => {
    for (const city of CITIES) {
      const list = listOf(city);
      const out = list.toilets.filter((t) => !t.working).slice(0, 50);
      for (const t of out) {
        expect(stateAt(list, t.id, "2026-12-23", "12:00")).toBe("out");
      }
    }
  });
});
