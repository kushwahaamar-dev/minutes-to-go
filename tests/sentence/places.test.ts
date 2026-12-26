import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { grouped, PLACES } from "../../src/sentence/places.ts";
import { en } from "../../src/words/en/index.ts";

const ids = Object.keys(
  JSON.parse(
    readFileSync(new URL("../../data/streets/cities.json", import.meta.url), "utf8"),
  ),
);

describe("the cities of the sentence", () => {
  it("has a place and a country name for every city the site can have", () => {
    for (const id of ids) {
      const place = PLACES[id];
      expect(place, id).toBeDefined();
      expect(en.sentence.countries[place!.country], id).toBeDefined();
    }
    for (const place of Object.values(PLACES))
      expect(en.sentence.countries[place.country]).toBeDefined();
  });

  const choices = (list: string[]) => list.map((id) => ({ id, name: id }));

  it("groups by region and sorts each by name, with 7 or with 25", () => {
    const seven = grouped(
      choices(["paris", "newyork", "hongkong", "berlin", "lyon", "vienna", "munich"]),
      "en",
    );
    expect(seven.map((g) => g.region)).toEqual(["north-america", "europe", "asia"]);
    expect(seven[1]!.cities.map((c) => c.id)).toEqual([
      "berlin",
      "lyon",
      "munich",
      "paris",
      "vienna",
    ]);
    expect(seven[1]!.cities[0]!.country).toBe("de");

    const many = grouped(choices(Object.keys(PLACES)), "en");
    expect(many.map((g) => g.region)).toEqual([
      "north-america",
      "europe",
      "asia",
      "oceania",
    ]);
    expect(many.flatMap((g) => g.cities)).toHaveLength(Object.keys(PLACES).length);
  });

  it("keeps a city nobody has placed yet, last and without a country", () => {
    const out = grouped(choices(["paris", "atlantis"]), "en");
    expect(out.at(-1)).toMatchObject({
      region: null,
      cities: [{ id: "atlantis", country: null }],
    });
  });
});
