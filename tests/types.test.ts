import { expect, test } from "vitest";
import { WORLD } from "../src/core/types.ts";

test("a map unit is about 4 cm at the equator", () => {
  expect((40_075_017 / WORLD) * 100).toBeCloseTo(3.7, 1);
});
