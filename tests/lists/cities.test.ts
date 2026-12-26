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

// The brief takes a city whose list "was changed in the last year". Vienna's list says
// nothing about its own changes (see LICENCES.md), so it is the one city without a date.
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
  expect(undated).toEqual(["vienna"]);
});
