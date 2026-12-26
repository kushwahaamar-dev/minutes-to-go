import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { grouped, PLACES } from "../../src/sentence/places.ts";
import { en } from "../../src/words/en/index.ts";

const ids = Object.keys(
  JSON.parse(
    readFileSync(new URL("../../data/streets/cities.json", import.meta.url), "utf8"),
  ),
);

const words = (locale = "en", names: Record<string, string> = en.sentence.countries) => ({
  locale,
  countryName: (code: string) => names[code] ?? code,
  otherCities: en.sentence.otherCities,
});

describe("the cities of the sentence", () => {
  it("has a country for every city the site can have, and a name for every country", () => {
    for (const id of ids) {
      const place = PLACES[id];
      expect(place, id).toBeDefined();
      expect(en.sentence.countries[place!.country], id).toBeDefined();
    }
    for (const place of Object.values(PLACES))
      expect(en.sentence.countries[place.country]).toBeDefined();
  });

  const choices = (list: string[]) =>
    list.map((id) => ({ id, name: en.cities.name(id) }));

  it("groups by country and sorts countries and cities by name, with 7 or with 25", () => {
    const seven = grouped(
      choices(["paris", "newyork", "hongkong", "berlin", "lyon", "vienna", "munich"]),
      words(),
    );
    expect(seven.map((g) => g.title)).toEqual([
      "Austria",
      "China",
      "France",
      "Germany",
      "United States",
    ]);
    expect(seven[3]!.cities.map((c) => c.id)).toEqual(["berlin", "munich"]);

    const many = grouped(choices(Object.keys(PLACES)), words());
    expect(many.map((g) => g.country)).toEqual([
      "au",
      "at",
      "cn",
      "fr",
      "de",
      "it",
      "nz",
      "us",
    ]);
    expect(many.flatMap((g) => g.cities)).toHaveLength(Object.keys(PLACES).length);
  });

  it("sorts the countries by their names in the language of the page", () => {
    const german = {
      ...en.sentence.countries,
      us: "Vereinigte Staaten",
      at: "Österreich",
    };
    const out = grouped(
      choices(["newyork", "vienna", "paris"]),
      words("de", {
        ...german,
        fr: "Frankreich",
      }),
    );
    expect(out.map((g) => g.title)).toEqual([
      "Frankreich",
      "Österreich",
      "Vereinigte Staaten",
    ]);
  });

  it("keeps a city nobody has placed yet, last, under other cities", () => {
    const out = grouped(choices(["paris", "atlantis"]), words());
    expect(out.at(-1)).toMatchObject({
      country: null,
      title: "Other cities",
      cities: [{ id: "atlantis" }],
    });
  });

  describe("search", () => {
    const all = choices(Object.keys(PLACES));
    const ids = (query: string) =>
      grouped(all, words(), query).flatMap((g) => g.cities.map((c) => c.id));

    it("finds a city by its name wherever the letters stand, without caring for case", () => {
      expect(ids("york")).toEqual(["newyork"]);
      expect(ids("  FRAN").sort()).toEqual([
        "lyon",
        "paris",
        "sanfrancisco",
        "strasbourg",
      ]);
    });

    it("finds all the cities of a country by the country's name", () => {
      expect(ids("germany").sort()).toEqual(
        ["berlin", "cologne", "freiburg", "munich", "rostock"].sort(),
      );
    });

    it("does not mind accents", () => {
      const out = grouped([{ id: "munich", name: "München" }], words(), "munchen");
      expect(out.flatMap((g) => g.cities)).toHaveLength(1);
      expect(
        grouped([{ id: "x", name: "Straße" }], words(), "strasse").flatMap(
          (g) => g.cities,
        ),
      ).toHaveLength(1);
    });

    it("says nothing is found with no groups, and everything with an empty query", () => {
      expect(grouped(all, words(), "zzzz")).toEqual([]);
      expect(ids("")).toHaveLength(all.length);
    });
  });
});
