import { describe, expect, it } from "vitest";
import type { Numbers } from "../../src/app/files.ts";
import { csvOf, figuresOf, jsonOf, streetsWithinTen } from "../../src/dark/figures.ts";

const hours = (open: number) =>
  Array.from({ length: 24 }, (_, hour) => ({
    hour,
    all: { open: open + hour, within: { "10": { open: 0.4567 + hour / 100 } } },
  }));

const numbers = {
  days: { wednesday: "2026-12-23" },
  cities: {
    paris: { listed: 601, days: { wednesday: hours(100) } },
    newyork: { listed: 1097, days: { wednesday: hours(7) } },
  },
} as unknown as Numbers;

describe("the figures as files", () => {
  const figures = figuresOf(numbers, { newyork: "New York", paris: "Paris" });

  it("has a row for every city and every hour, from the numbers file", () => {
    expect(figures).toHaveLength(48);
    expect(figures[23]).toEqual({
      city: "New York",
      hour: 23,
      onTheList: 1097,
      listedAsOpen: 30,
      streetsWithinTen: 69,
    });
  });

  it("writes CSV with a header and one line a row", () => {
    const lines = csvOf(figures).trim().split("\n");
    expect(lines[0]).toBe(
      "city,hour,on_the_list,listed_as_open,streets_within_10_minutes_percent",
    );
    expect(lines).toHaveLength(49);
    expect(lines[1]).toBe("New York,0,1097,7,46");
  });

  it("quotes a name with a comma", () => {
    expect(csvOf([{ ...figures[0]!, city: 'Washington, "DC"' }])).toContain(
      '"Washington, ""DC"""',
    );
  });

  it("writes JSON that says the same as the CSV", () => {
    const rows = JSON.parse(jsonOf(figures));
    expect(rows).toHaveLength(48);
    expect(rows[1]).toEqual({
      city: "New York",
      hour: 1,
      on_the_list: 1097,
      listed_as_open: 8,
      streets_within_10_minutes_percent: 47,
    });
  });

  it("gives no share for a city the file does not have", () => {
    expect(streetsWithinTen(numbers, "oslo", 4)).toBeUndefined();
  });
});
