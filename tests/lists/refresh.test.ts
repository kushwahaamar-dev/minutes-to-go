import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import type { Adapter } from "../../data/lists/adapter.ts";
import { serialise } from "../../data/lists/common.ts";
import { problem, refreshCity } from "../../data/lists/refresh.ts";
import { readHours } from "../../data/lists/hours.ts";
import type { CityList, Toilet } from "../../src/core/types.ts";

const toilet = (id: string, lon = 1, lat = 1, hours = "8-17"): Toilet => ({
  id,
  from: "list",
  name: id,
  where: null,
  lon,
  lat,
  kind: "street",
  working: true,
  note: null,
  hours: readHours(hours, "de"),
  access: "public",
  urinalOnly: false,
  free: null,
  price: null,
  stepFree: null,
  baby: null,
  touched: null,
  link: null,
});

function adapterOf(rows: () => Toilet[], city = "test"): Adapter {
  return {
    city,
    box: [0, 0, 2, 2],
    info: {
      title: "t",
      owner: "o",
      url: "u",
      licence: "l",
      licenceUrl: "lu",
      credit: "c",
      report: null,
    },
    fetch: async () => ({}),
    parse: () => ({ toilets: rows(), changed: "2026-01-01" }),
  };
}

const many = (n: number) =>
  Array.from({ length: n }, (_, i) => toilet(`t${String(i).padStart(3, "0")}`));
const never = async () => "";

test("one toilet per line, sorted by id", () => {
  const list = {
    city: "x",
    list: {},
    toilets: [toilet("b"), toilet("a")],
  } as unknown as CityList;
  const lines = serialise(list).split("\n");
  expect(lines[1]).toContain('"id":"a"');
  expect(lines[2]).toContain('"id":"b"');
  expect(lines).toHaveLength(5);
});

test("writes once, then leaves the file alone when only the day changed", async () => {
  const dir = mkdtempSync(join(tmpdir(), "lists-"));
  const a = adapterOf(() => many(20));
  expect(
    (await refreshCity(a, { dir, root: dir, today: "2026-12-01", get: never })).status,
  ).toBe("written");
  const before = readFileSync(join(dir, "test.json"), "utf8");
  expect(
    (await refreshCity(a, { dir, root: dir, today: "2026-12-02", get: never })).status,
  ).toBe("unchanged");
  expect(readFileSync(join(dir, "test.json"), "utf8")).toBe(before);
});

test("a list that shrinks by half never overwrites the good one", async () => {
  const dir = mkdtempSync(join(tmpdir(), "lists-"));
  await refreshCity(
    adapterOf(() => many(20)),
    { dir, root: dir, today: "2026-12-01", get: never },
  );
  const before = readFileSync(join(dir, "test.json"), "utf8");
  const out = await refreshCity(
    adapterOf(() => many(10)),
    { dir, root: dir, today: "2026-12-02", get: never },
  );
  expect(out.status).toBe("failed");
  expect(out.message).toContain("20 rows became 10");
  expect(readFileSync(join(dir, "test.json"), "utf8")).toBe(before);
});

test("toilets outside the city stop the write", () => {
  const rows = [...many(8), toilet("far", 50, 50), toilet("far2", 51, 51)];
  const next = { city: "test", list: {}, toilets: rows } as unknown as CityList;
  expect(
    problem(
      adapterOf(() => rows),
      next,
      null,
    ),
  ).toContain("2 of 10 toilets are outside");
});

test("hours that stop being readable stop the write", () => {
  const prev = { toilets: many(20) } as CityList;
  const next = {
    toilets: many(20).map((t) => ({ ...t, hours: readHours("zu den Zeiten", "de") })),
  } as CityList;
  expect(
    problem(
      adapterOf(() => []),
      next,
      prev,
    ),
  ).toContain("hours read fell");
});

test("one failing city does not stop the next", async () => {
  const dir = mkdtempSync(join(tmpdir(), "lists-"));
  writeFileSync(join(dir, "bad.json"), "keep");
  const bad = adapterOf(() => {
    throw new Error("columns gone: x");
  }, "bad");
  const good = adapterOf(() => many(5), "good");
  const outcomes = [];
  for (const a of [bad, good])
    outcomes.push(
      await refreshCity(a, { dir, root: dir, today: "2026-12-01", get: never }),
    );
  expect(outcomes.map((o) => o.status)).toEqual(["failed", "written"]);
  expect(readFileSync(join(dir, "bad.json"), "utf8")).toBe("keep");
});
