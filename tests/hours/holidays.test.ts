import { describe, expect, test } from "vitest";
import fixtures from "../fixtures/holidays.json";
import { dateOf, dayNumber, holidayOn } from "../../src/hours/index.ts";
import { weekday } from "../../src/hours/dates.ts";

/**
 * The fixtures were read on 2026-12-26 from the official calendars named in each entry's url:
 * the US Office of Personnel Management, gov.uk, the French state's calendar API, the City
 * of Vienna and the City of Munich. Berlin and the years 2029 and 2030 of Munich and Vienna
 * have no official calendar here and are checked by hand below.
 */
const sources: Record<string, string> = {
  "us-federal": "new-york",
  france: "paris",
  vienna: "vienna",
  munich: "munich",
  nrw: "cologne",
  "alsace-moselle": "strasbourg",
  italy: "bologna",
  netherlands: "amsterdam",
  "san-francisco": "sanfrancisco",
  "new-zealand-wellington": "wellington",
  alberta: "edmonton",
  queensland: "brisbane",
  "mecklenburg-vorpommern": "rostock",
  "baden-wuerttemberg": "freiburg",
};

function rule(city: string, year: number): string[] {
  const out: string[] = [];
  for (let d = dayNumber(`${year}-01-01`); d <= dayNumber(`${year}-12-31`); d++) {
    if (holidayOn(city, d)) out.push(dateOf(d));
  }
  return out;
}

describe("against the official calendars", () => {
  for (const [key, city] of Object.entries(sources)) {
    const src = (
      fixtures as unknown as Record<
        string,
        { years: [number, number]; dates: Record<string, string> }
      >
    )[key]!;
    for (let year = src.years[0]; year <= src.years[1]; year++) {
      test(`${city} ${year}`, () => {
        const official = Object.keys(src.dates).filter((d) => d.startsWith(String(year)));
        let ours = rule(city, year);
        // The federal calendar has no Election Day; it is a city holiday.
        // Kept out because the official list has none of them: the federal calendar has no
        // Election Day and gives a weekend holiday only as its weekday, and the city of Vienna
        // does not list the two Sundays, which are holidays by Austrian law.
        const extra = new Set(
          key === "vienna"
            ? ["Easter Sunday", "Whit Sunday"]
            : key === "us-federal"
              ? ["Election Day"]
              : [],
        );
        ours = ours.filter((d) => {
          const day = dayNumber(d);
          if (extra.has(holidayOn(city, day)!)) return false;
          return key !== "us-federal" || weekday(day) < 5 || official.includes(d);
        });
        expect(ours).toEqual(official.sort());
        expect(official.length).toBeGreaterThan(0);
      });
    }
  }
});

/**
 * The later years of the newer cities. Each date was worked out by hand from the rule the
 * official page states (Easter from the church's table, "third Monday", the weekend rule of
 * the holiday act), because the official calendars stop earlier: see each fixture's `years`.
 */
describe("by hand, the years after the official calendars", () => {
  const older = ["us-federal", "france", "vienna", "munich"];
  for (const [key, city] of Object.entries(sources).filter(([k]) => !older.includes(k))) {
    const src = (
      fixtures as unknown as Record<
        string,
        { years: [number, number]; dates: Record<string, string> }
      >
    )[key]!;
    for (let year = src.years[1] + 1; year <= 2030; year++) {
      test(`${city} ${year}`, () => {
        const dates = Object.keys(src.dates)
          .filter((d) => d.startsWith(String(year)))
          .sort();
        expect(dates.length).toBeGreaterThan(0);
        expect(rule(city, year)).toEqual(dates);
      });
    }
  }
});

describe("by hand", () => {
  test("New York's Election Day, from the state's calendar of general elections", () => {
    expect(holidayOn("new-york", dayNumber("2026-11-03"))).toBe("Election Day");
    expect(holidayOn("new-york", dayNumber("2027-11-02"))).toBe("Election Day");
    expect(holidayOn("new-york", dayNumber("2028-11-07"))).toBe("Election Day");
  });
  test("Berlin, from visitBerlin's calendar pages for 2026 and 2027", () => {
    // 8 March 2027 and Easter 26 and 29 March 2027 are named on the page.
    expect(holidayOn("berlin", dayNumber("2027-03-08"))).toBe(
      "International Women's Day",
    );
    expect(holidayOn("berlin", dayNumber("2027-03-26"))).toBe("Good Friday");
    expect(holidayOn("berlin", dayNumber("2027-03-29"))).toBe("Easter Monday");
    expect(rule("berlin", 2026)).toEqual([
      "2026-01-01",
      "2026-03-08",
      "2026-04-03",
      "2026-04-06",
      "2026-05-01",
      "2026-05-14",
      "2026-05-25",
      "2026-10-03",
      "2026-12-25",
      "2026-12-26",
    ]);
    expect(rule("berlin", 2027)).toHaveLength(10);
  });
  test("Berlin has no Corpus Christi and Munich has", () => {
    expect(holidayOn("berlin", dayNumber("2026-06-04"))).toBeNull();
    expect(holidayOn("munich", dayNumber("2026-06-04"))).toBe("Corpus Christi");
  });
  test("a city without rules is an error, not an ordinary day", () => {
    expect(() => holidayOn("atlantis", 20000)).toThrow(/atlantis/);
  });
});
