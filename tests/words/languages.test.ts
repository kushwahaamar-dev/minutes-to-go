import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  fromBrowser,
  regionFrom,
  splitLanguage,
  withLanguage,
} from "../../src/words/choose.ts";
import { en } from "../../src/words/en/index.ts";
import {
  ALL_LANGUAGES,
  LANGUAGES,
  loadWords,
  statusOf,
  translationOf,
  wordsFor,
} from "../../src/words/languages.ts";
import { fill, pieces, slotsOf } from "../../src/words/template.ts";
import { overlay } from "../../src/words/translation.ts";
import { formatFor } from "../../src/words/format.ts";
import { gaps } from "./gaps.ts";

const folders = readdirSync(new URL("../../src/words/", import.meta.url), {
  withFileTypes: true,
})
  .filter((e) => e.isDirectory() && e.name !== "en")
  .map((e) => e.name)
  .sort();

describe("every language against English", () => {
  it("has a folder for each language the code knows, and no other", () => {
    expect(folders).toEqual(ALL_LANGUAGES.filter((l) => l !== "en").sort());
  });

  for (const lang of folders as ("fr" | "de" | "es" | "it")[]) {
    const { finished, same } = statusOf(lang);

    it(`${lang}: has no key English does not have, and every function takes the arguments English's takes`, async () => {
      const g = gaps(await translationOf(lang), same);
      expect(g.stray).toEqual([]);
      expect(g.wrong).toEqual([]);
    });

    it(`${lang}: puts the slots of the sentence in its own order, each once`, async () => {
      const t = (await translationOf(lang)).sentence?.template;
      if (t !== undefined) expect(slotsOf(t).sort()).toEqual(["city", "minutes"]);
    });

    if (finished) {
      it(`${lang}: is finished, so nothing is missing and nothing is left in English`, async () => {
        const g = gaps(await translationOf(lang), same);
        expect(g.missing).toEqual([]);
        expect(g.left).toEqual([]);
      });
    } else {
      it(`${lang}: is not finished, so it is not offered`, async () => {
        const g = gaps(await translationOf(lang), same);
        // The count of what is still to do; it goes to zero before `finished` is turned on.
        console.info(`${lang}: ${g.missing.length} strings missing`);
        expect(LANGUAGES).not.toContain(lang);
      });
    }
  }

  it("offers English and the finished languages, and nothing else", () => {
    expect(LANGUAGES).toEqual(
      ALL_LANGUAGES.filter((l) => l === "en" || statusOf(l).finished),
    );
  });
});

describe("the checker", () => {
  it("finds what is missing, what is too much, what is left in English and what takes other arguments", () => {
    const g = gaps({
      app: { wordmark: en.app.wordmark, menu: "Menü", extra: "x" },
      sentence: { minutes: (a: unknown) => String(a) },
    });
    expect(g.stray).toEqual(["app.extra"]);
    expect(g.left).toEqual(["app.wordmark"]);
    expect(g.wrong[0]).toContain("sentence.minutes");
    expect(g.missing).toContain("app.find");
    expect(gaps({ app: { wordmark: en.app.wordmark } }, ["app.wordmark"]).left).toEqual(
      [],
    );
  });
});

describe("loading a language", () => {
  it("gives English until a language is fetched, then its own words over English", async () => {
    expect(wordsFor("de")).toBe(en);
    const de = await loadWords("de");
    expect(wordsFor("de")).toBe(de);
    expect(de.sentence.minutesLabel).toBe("Gehminuten");
    expect(de.app.menu).toBe("Menü");
    expect(en.sentence.minutesLabel).toBe("Minutes of walking");
  });

  it("puts a translation over a tree without changing the tree", () => {
    const base = { a: { b: "x", c: "y" }, d: [1] };
    expect(overlay(base, { a: { b: "z" } })).toEqual({ a: { b: "z", c: "y" }, d: [1] });
    expect(base.a.b).toBe("x");
  });
});

describe("the sentence is one template with two slots", () => {
  it("cuts a template at its slots and fills it again", () => {
    expect(pieces("Within {minutes} of a toilet in {city}")).toEqual([
      "Within ",
      { slot: "minutes" },
      " of a toilet in ",
      { slot: "city" },
    ]);
    expect(fill("{city}: {minutes}.", { minutes: "10 minutes", city: "Paris" })).toBe(
      "Paris: 10 minutes.",
    );
  });

  it("changes the city's form in French and keeps German's order", async () => {
    const fr = await loadWords("fr");
    const de = await loadWords("de");
    expect(fr.cities.in("paris")).toBe("à Paris");
    expect(fr.cities.name("freiburg")).toBe("Fribourg-en-Brisgau");
    expect(fr.sentence.template.endsWith("{city}")).toBe(true);
    expect(de.cities.in("munich")).toBe("München");
    const f = formatFor("fr", "paris");
    expect(fr.sentence.minutes(f, 1)).toBe("1\u00a0minute");
    expect(fr.sentence.minutes(f, 10)).toBe("10\u00a0minutes");
    expect(de.sentence.minutes(formatFor("de", "berlin"), 1)).toBe("1 Minute");
  });
});

describe("choosing the language", () => {
  it("reads the language from the start of an address, only if it is offered", () => {
    expect(splitLanguage("/de/berlin", ["en", "de"])).toEqual({
      lang: "de",
      path: "/berlin",
    });
    expect(splitLanguage("/de", ["en", "de"])).toEqual({ lang: "de", path: "/" });
    expect(splitLanguage("/de/berlin", ["en"])).toEqual({
      lang: null,
      path: "/de/berlin",
    });
    expect(splitLanguage("/berlin", ["en", "de"])).toEqual({
      lang: null,
      path: "/berlin",
    });
    expect(splitLanguage("/en/berlin", ["en", "de"])).toEqual({
      lang: null,
      path: "/en/berlin",
    });
    expect(splitLanguage("/dessau", ["en", "de"])).toEqual({
      lang: null,
      path: "/dessau",
    });
  });

  it("writes it back: English has no prefix", () => {
    expect(withLanguage("en", "/berlin")).toBe("/berlin");
    expect(withLanguage("de", "/berlin")).toBe("/de/berlin");
    expect(withLanguage("de", "/")).toBe("/de");
  });

  it("takes the first language of the browser that is offered", () => {
    expect(fromBrowser(["fr-CA", "en"], ["en", "fr"])).toBe("fr");
    expect(fromBrowser(["fr-CA", "de"], ["en", "de"])).toBe("de");
    expect(fromBrowser(["ja", "sv"], ["en", "de"])).toBe("en");
    expect(fromBrowser([], ["en", "de"])).toBe("en");
  });

  it("knows the visitor's country only when a tag says it", () => {
    expect(regionFrom(["en-US", "en"])).toBe("US");
    expect(regionFrom(["en", "fr-FR"])).toBe("FR");
    expect(regionFrom(["en"])).toBeUndefined();
    expect(regionFrom(["not a tag"])).toBeUndefined();
  });
});

describe("French public holidays", () => {
  it("has a French name for every holiday the rules know", async () => {
    const { names } = await import("../../src/words/fr/holidays.ts");
    const { CITIES, holidayOn } = await import("../../src/hours/index.ts");
    const { dayNumber } = await import("../../src/hours/dates.ts");
    const first = dayNumber("2026-01-01");
    const seen = new Set<string>();
    for (const city of Object.keys(CITIES))
      for (let d = first; d < first + 3 * 366; d++) {
        const name = holidayOn(city, d);
        if (name) seen.add(name);
      }
    expect(seen.size).toBeGreaterThan(40);
    expect([...seen].filter((n) => !(n in names))).toEqual([]);
  });
});
