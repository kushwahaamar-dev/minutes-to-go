import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { listsOnDisk, withFigures } from "../../scripts/readme.ts";
import { cityName } from "../../src/words/en/cities.ts";
import { numbers } from "./helpers.ts";

const root = new URL("../../", import.meta.url);
const readme = readFileSync(new URL("README.md", root), "utf8");

it("README.md holds the figures of docs/numbers.json and the cities of lists/ as they are now", () => {
  expect(withFigures(readme, numbers, listsOnDisk(root))).toBe(readme);
});

it("names every city that has a list, with its list", () => {
  for (const [id, l] of Object.entries(listsOnDisk(root)))
    expect(readme, id).toContain(`| ${cityName(id)} | ${l.list.title}`);
});
