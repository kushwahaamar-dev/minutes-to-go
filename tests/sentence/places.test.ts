import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { listed, PLACES } from "../../src/sentence/places.ts";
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

  it("lists every city once, by name in the page's language, with its country beside it", () => {
    const rows = listed(choices(Object.keys(PLACES)), words());
    expect(rows).toHaveLength(Object.keys(PLACES).length);
    const names = rows.map((r) => r.name);
    expect(names).toEqual([...names].sort(new Intl.Collator("en").compare));
    expect(rows.find((r) => r.id === "berlin")).toMatchObject({ country: "Germany" });
    expect(rows.find((r) => r.id === "newyork")).toMatchObject({
      country: "United States",
    });
  });

  it("sorts by the names of the language of the page, with 7 or with 25", () => {
    const seven = listed(
      choices(["paris", "newyork", "berlin", "lyon", "vienna", "munich", "brisbane"]),
      words(),
    );
    expect(seven.map((r) => r.id)).toEqual([
      "berlin",
      "brisbane",
      "lyon",
      "munich",
      "newyork",
      "paris",
      "vienna",
    ]);
    const many = Array.from({ length: 25 }, (_, i) => ({
      id: `c${i}`,
      name: `City ${i}`,
    }));
    expect(listed(many, words())).toHaveLength(25);
  });

  it("writes the country in the language of the page", () => {
    const out = listed(
      choices(["newyork", "vienna"]),
      words("de", {
        ...en.sentence.countries,
        us: "Vereinigte Staaten",
        at: "Österreich",
      }),
    );
    expect(out.map((r) => r.country)).toEqual(["Vereinigte Staaten", "Österreich"]);
  });

  it("keeps a city nobody has placed yet, under the word for other cities", () => {
    const out = listed(choices(["paris", "atlantis"]), words());
    expect(out.find((r) => r.id === "atlantis")).toMatchObject({
      country: "Other cities",
    });
  });

  describe("search", () => {
    const all = choices(Object.keys(PLACES));
    const ids = (query: string) => listed(all, words(), query).map((c) => c.id);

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
      expect(
        listed([{ id: "munich", name: "München" }], words(), "munchen"),
      ).toHaveLength(1);
      expect(listed([{ id: "x", name: "Straße" }], words(), "strasse")).toHaveLength(1);
    });

    it("finds nothing for nonsense, and everything for an empty query", () => {
      expect(listed(all, words(), "zzzz")).toEqual([]);
      expect(ids("")).toHaveLength(all.length);
    });
  });
});
