import { existsSync, readFileSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";

const root = new URL("../../", import.meta.url);
const text = readFileSync(new URL("data/lists/LICENCES.md", root), "utf8");
const lines = text.split("\n");
const headings = lines.filter((l) => l.startsWith("## ")).map((l) => l.slice(3));
const cities = readdirSync(new URL("lists/", root))
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(new URL(`lists/${f}`, root), "utf8")).list.title);

test("no line points to a section that does not exist", () => {
  // "see below", "the open question above": the file has no section of that kind
  const pointers = lines.filter((l) => /\b(below|above)\b/i.test(l));
  expect(pointers.map((l) => l.slice(0, 80))).toEqual([]);
  // links to a heading of the file
  for (const m of text.matchAll(/\]\(#([^)]+)\)/g)) {
    const known = headings.map((h) => h.toLowerCase().replace(/[^\w]+/g, "-"));
    expect(known, m[1]).toContain(m[1]);
  }
  // "the Berlin section" and the like name a heading
  for (const m of text.matchAll(/the ([A-Z][\w ]+?) section\b/g))
    expect(headings, m[0]).toContain(m[1]);
});

test("every file path it names exists", () => {
  for (const m of text.matchAll(/`((?:tests|src|data|scripts|docs|lists)\/[^`<>*]+)`/g))
    expect(existsSync(new URL(m[1]!, root)), m[1]).toBe(true);
});

test("each section is named once, and every city on the site has one", () => {
  expect(new Set(headings).size).toBe(headings.length);
  expect(headings.length).toBeGreaterThan(cities.length);
  const names = [
    "New York",
    "Paris",
    "Berlin",
    "Vienna",
    "Munich",
    "Lyon",
    "Hong Kong",
    "Cologne",
    "Strasbourg",
    "Bologna",
    "San Francisco",
    "Wellington",
    "Brisbane",
    "Rostock",
    "Freiburg",
  ];
  for (const n of names) expect(headings, n).toContain(n);
});

test("says which cities were looked at and left out, with the reason", () => {
  for (const city of ["Amsterdam", "Edmonton", "Ottawa", "Toronto", "London"])
    expect(text, city).toMatch(new RegExp(`^- ${city}[^\\n]*(percent|%)`, "m"));
});
