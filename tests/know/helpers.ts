import { readFileSync } from "node:fs";
import type { Numbers } from "../../src/app/files.ts";
import type { CityList } from "../../src/core/types.ts";
import { cityFacts } from "../../src/know/index.ts";
import { cityName } from "../../src/words/en/cities.ts";

const root = new URL("../../", import.meta.url);

export const CITIES = [
  "newyork",
  "paris",
  "berlin",
  "munich",
  "vienna",
  "lyon",
  "hongkong",
];

export const numbers: Numbers = JSON.parse(
  readFileSync(new URL("docs/numbers.json", root), "utf8"),
);

export const listOf = (id: string): CityList =>
  JSON.parse(readFileSync(new URL(`lists/${id}.json`, root), "utf8"));

export const factsOf = (today = "2026-12-30") =>
  CITIES.map((id) => cityFacts(id, cityName(id), listOf(id), numbers, today));
