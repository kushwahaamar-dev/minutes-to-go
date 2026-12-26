import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { hongkong } from "../../data/lists/cities/hongkong.ts";
import { lyonHours } from "../../data/lists/cities/lyon.ts";

const sample = (name: string) =>
  readFileSync(join(import.meta.dirname, "samples", name), "utf8");

test("Hong Kong keeps only toilets, reads 24 hours, and closes a suspended one", () => {
  const { toilets, changed } = hongkong.parse({ data: sample("hongkong.xml") });
  expect(changed).toBe("2026-12-18");
  expect(toilets.map((t) => [t.id, t.working, t.hours.read])).toEqual([
    ["hk-1", false, "read"],
    ["hk-7", true, "read"],
    ["hk-1443", true, "none"],
  ]);
  expect(toilets[0]!.name).toBe("Wa Hing Lane Public Toilet & Bathhouse");
  expect(toilets[1]!.hours.seasons[0]!.week[2]).toEqual([[0, 1440]]);
});

test("Hong Kong stops when the file loses a column", () => {
  const xml = sample("hongkong.xml").replaceAll("openHr_e", "hours");
  expect(() => hongkong.parse({ data: xml })).toThrow("columns gone");
});

test("Lyon schema.org hours run past midnight", () => {
  const h = lyonHours([
    { opens: "06:00", closes: "02:00", dayOfWeek: ["http://schema.org/Friday"] },
  ]);
  expect(h.seasons[0]!.week[4]).toEqual([[360, 1560]]);
  expect(lyonHours(null).read).toBe("none");
});
