import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { silentFilters } from "../../src/filters/counts.ts";
import type { Toilet } from "../../src/core/types.ts";

const folder = new URL("../../lists/", import.meta.url);
const lists = readdirSync(folder)
  .filter((f) => /^[a-z]+\.json$/.test(f))
  .map((f) => ({
    name: f.replace(".json", ""),
    toilets: (
      JSON.parse(readFileSync(new URL(f, folder), "utf8")) as { toilets: Toilet[] }
    ).toilets,
  }));

/** The lists that say nothing about a filter, found by counting, not by hand. */
describe("the filters a city's list cannot answer", () => {
  it("covers every list", () => {
    expect(lists.length).toBeGreaterThanOrEqual(14);
  });

  it.each(lists)("is, for $name, what no entry of the list says anything about", (c) => {
    const own = c.toilets.filter((t) => t.from === "list");
    const said = (k: "stepFree" | "free" | "baby") => own.some((t) => t[k] !== null);
    expect(silentFilters(c.toilets).sort()).toEqual(
      (["stepFree", "free", "baby"] as const).filter((k) => !said(k)).sort(),
    );
  });

  it("names the silences the readers found", () => {
    const silent = (name: string) =>
      silentFilters(lists.find((l) => l.name === name)!.toilets);
    expect(silent("sanfrancisco").sort()).toEqual(["baby", "free", "stepFree"]);
    expect(silent("lyon").sort()).toEqual(["baby", "free", "stepFree"]);
    for (const name of ["freiburg", "rostock", "strasbourg", "wellington"])
      expect(silent(name)).toContain("free");
    expect(silent("newyork")).toEqual([]);
    expect(silent("paris")).toEqual([]);
  });

  it("ignores what OpenStreetMap says: only the city's own list speaks for the city", () => {
    const entry = (from: "list" | "osm", stepFree: boolean | null) =>
      ({ from, stepFree, free: null, baby: null }) as Toilet;
    expect(silentFilters([entry("osm", true), entry("list", null)])).toContain(
      "stepFree",
    );
    expect(silentFilters([entry("osm", null), entry("list", false)])).not.toContain(
      "stepFree",
    );
  });
});
