import { existsSync, readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { CityList } from "../../src/core/types.ts";
import { cityRules } from "../../src/hours/holidays.ts";
import { dayNumber, now, state } from "../../src/hours/index.ts";

const lists = new URL("../../lists/", import.meta.url);
const streets = new URL("../../public/streets/", import.meta.url);
const cities = readdirSync(lists)
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.slice(0, -5));

test("there are lists", () => {
  expect(cities.length).toBeGreaterThanOrEqual(7);
});

for (const city of cities) {
  test(`${city} has a clock, holidays and a street file, and its list can be asked`, () => {
    expect(() => cityRules(city)).not.toThrow();
    expect(
      readdirSync(streets).filter((f) => f.startsWith(`${city}.`) && f.endsWith(".bin")),
    ).toHaveLength(1);
    const list: CityList = JSON.parse(
      readFileSync(new URL(`${city}.json`, lists), "utf8"),
    );
    expect(existsSync(new URL(`${city}.json`, lists))).toBe(true);
    const states = new Set(list.toilets.map((t) => state(t, now(city), list)));
    expect(states.size).toBeGreaterThan(0);
  });
}

// The brief takes a city whose list "was changed in the last year", or a live register. Two
// lists are live registers that give no recent date (see LICENCES.md): Vienna's says nothing
// about its changes, and Cologne's portal record is dated
// 2025-11-27 while the operator serves the file live and calls the update interval continuous.
test("each list says when its owner last changed it, within a year", () => {
  const undated: string[] = [];
  for (const city of cities) {
    const list: CityList = JSON.parse(
      readFileSync(new URL(`${city}.json`, lists), "utf8"),
    );
    const age = list.list.changed
      ? dayNumber(list.list.fetched) - dayNumber(list.list.changed)
      : null;
    if (age === null || age > 365) undated.push(city);
  }
  expect(undated).toEqual(["cologne", "vienna"]);
});

/**
 * The brief's 60 percent: of the entries that could light a street, which are the working
 * ones open to anyone and not a urinal only, the share whose hours the reader could read.
 * The figure is in each test's name.
 */
for (const city of cities) {
  const list: CityList = JSON.parse(readFileSync(new URL(`${city}.json`, lists), "utf8"));
  const could = list.toilets.filter(
    (t) => t.working && t.access === "public" && !t.urinalOnly,
  );
  const readable = could.filter((t) => t.hours.read === "read");
  const share = readable.length / could.length;
  test(`${city}: ${readable.length} of ${could.length} entries that could light a street have readable hours (${(share * 100).toFixed(1)} percent)`, () => {
    expect(share).toBeGreaterThanOrEqual(0.6);
  });
}
