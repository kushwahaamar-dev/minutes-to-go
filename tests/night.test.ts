import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface Check {
  id: string;
  verdict: "confirmed" | "contradicted" | "nothing found";
  source: string;
  date: string;
  words: string;
}

const folder = new URL("../lists/checked/", import.meta.url);
const files = readdirSync(folder).filter((f) => f.endsWith(".json"));

function read(file: string): Check[] {
  return JSON.parse(readFileSync(new URL(file, folder), "utf8"));
}

describe("lists/checked", () => {
  it("has a file for each city that was checked", () => {
    expect(files.sort()).toEqual([
      "berlin.json",
      "london.json",
      "lyon.json",
      "munich.json",
      "newyork.json",
      "paris.json",
      "vienna.json",
    ]);
  });

  for (const file of files) {
    describe(file, () => {
      const checks = read(file);

      it("names every entry once", () => {
        expect(new Set(checks.map((c) => c.id)).size).toBe(checks.length);
      });

      it("names entries that are in the list", () => {
        const list = JSON.parse(
          readFileSync(new URL(`../lists/${file}`, import.meta.url), "utf8"),
        );
        const ids = new Set<string>(list.toilets.map((t: { id: string }) => t.id));
        expect(checks.filter((c) => !ids.has(c.id))).toEqual([]);
        const marked = list.toilets.filter((t: { check?: unknown }) => t.check);
        expect(marked.length).toBe(checks.length);
      });

      it("uses only the three verdicts and a real date", () => {
        for (const c of checks) {
          expect(["confirmed", "contradicted", "nothing found"]).toContain(c.verdict);
          expect(c.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
          expect(c.words.length).toBeGreaterThan(10);
        }
      });

      it("gives an address for every verdict that rests on a page", () => {
        for (const c of checks.filter((c) => c.verdict !== "nothing found")) {
          expect(c.source).toMatch(/^https:\/\//);
        }
      });

      it("never counts OpenStreetMap as a second source", () => {
        for (const c of checks) expect(c.source).not.toMatch(/openstreetmap/i);
      });
    });
  }
});
