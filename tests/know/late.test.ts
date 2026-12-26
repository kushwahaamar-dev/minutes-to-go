import { describe, expect, it } from "vitest";
import { kindOf, parisName } from "../../data/lists/finish.ts";
import { accountAt, hoursWeCanRead } from "../../src/know/facts.ts";
import { dayNumber } from "../../src/hours/dates.ts";
import { holidayOn } from "../../src/hours/index.ts";
import { CITIES, factsOf, listOf, numbers } from "./helpers.ts";

const date = numbers.days.wednesday!;

describe("the account of the late hour", () => {
  it.each(CITIES)("%s: the named entries are all accounted for", (city) => {
    const a = accountAt(listOf(city), date, 23 * 60);
    expect(a.named).toBe(a.open + a.contradicted + a.asked + a.other);
    expect(a.confirmed).toBeLessThanOrEqual(a.open);
  });

  it("is no holiday in any city on the reference day", () => {
    for (const city of CITIES) expect(holidayOn(city, dayNumber(date))).toBeNull();
  });
});

describe("hours we can read", () => {
  it.each(CITIES)("%s: /how and the city facts use the same count", (city) => {
    const { could, readable } = hoursWeCanRead(listOf(city));
    const f = factsOf().find((x) => x.id === city)!;
    expect(readable).toBeLessThanOrEqual(could);
    expect(f.could).toBe(could);
    expect(f.readable).toBe(readable);
  });
});

describe("kinds of place", () => {
  it("tells a petrol station, a snack bar and a tennis club from the park", () => {
    expect(kindOf("Mobil Gas Station", "other")).toBe("petrol");
    expect(kindOf("Grand Central Parkway Gas", "other")).toBe("petrol");
    expect(kindOf("McCarren Tennis Center", "other")).toBe("sports");
    expect(kindOf("Concession Snack Bar", "other")).toBe("snackbar");
  });

  it("keeps the list's kind where the name says nothing", () => {
    expect(kindOf("Central Park", "park")).toBe("park");
  });
});

describe("Paris names", () => {
  it("writes abbreviations out and takes capitals and accents from the street file", () => {
    const streets = new Map([["quai jacques chirac", "Quai Jacques Chirac"]]);
    expect(parisName("73 quai jacques chirac", streets)).toBe("73 Quai Jacques Chirac");
    expect(parisName("1 av de la gare", new Map())).toMatch(/^1 Avenue /);
  });
});

describe("where", () => {
  it.each(CITIES)("%s: no toilet is without a name", (city) => {
    for (const t of listOf(city).toilets) expect(t.name || t.where).toBeTruthy();
  });
});
