import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { withFigures } from "../../scripts/readme.ts";
import { numbers } from "./helpers.ts";

it("README.md holds the figures of docs/numbers.json as they are now", () => {
  const readme = readFileSync(new URL("../../README.md", import.meta.url), "utf8");
  expect(withFigures(readme, numbers)).toBe(readme);
});
