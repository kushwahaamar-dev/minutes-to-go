import { describe, expect, it } from "vitest";
import { formatFor } from "../../src/words/format.ts";
import type { Words } from "../../src/words/index.ts";
import { ALL_LANGUAGES, loadWords } from "../../src/words/languages.ts";

const LANGS = ["en", "de", "fr", "es", "it"] as const;
const words = Object.fromEntries(
  await Promise.all(LANGS.map(async (l) => [l, await loadWords(l)])),
) as Record<(typeof LANGS)[number], Words>;

/** Wednesday. */
const TODAY = "2026-12-30";
const EIGHT = 8 * 60;

describe("the end of the hours, or the next opening, on a later day", () => {
  it("is checked in every language there is", () => {
    expect([...LANGS].sort()).toEqual([...ALL_LANGUAGES].sort());
  });

  it("is named by the day it falls on, and is called tomorrow only when it is tomorrow", () => {
    const say = (lang: (typeof LANGS)[number], days: number, minute = EIGHT) =>
      words[lang].corner.untilText(
        formatFor(lang, "berlin"),
        days * 1440 + minute,
        TODAY,
      );
    expect(LANGS.map((l) => say(l, 1))).toEqual([
      "tomorrow 08:00",
      "morgen 08:00\u00a0Uhr",
      "demain à 08:00",
      "las 08:00 de mañana",
      "08:00 di domani",
    ]);
    expect(LANGS.map((l) => say(l, 2))).toEqual([
      "Friday 08:00",
      "Freitag 08:00\u00a0Uhr",
      "vendredi à 08:00",
      "las 08:00 del viernes",
      "08:00 di venerdì",
    ]);
    // A day begins at midnight: the end of tomorrow is Friday 00:00.
    expect(say("en", 2, 0)).toBe("Friday 00:00");
    // A week on, the weekday alone would be read as today's.
    expect(LANGS.map((l) => say(l, 7))).toEqual([
      "Wednesday 6 January, 08:00",
      "Mittwoch, 6. Januar, 08:00\u00a0Uhr",
      "mercredi 6\u00a0janvier à 08:00",
      "las 08:00 del miércoles 6 de enero",
      "08:00 di mercoledì 6 gennaio",
    ]);
  });

  it("fits its sentence", () => {
    const shut = (lang: (typeof LANGS)[number], days: number) => {
      const w = words[lang];
      const f = formatFor(lang, "berlin");
      return w.toilet.shutUntil(w.corner.untilText(f, days * 1440 + EIGHT, TODAY));
    };
    const open = (lang: (typeof LANGS)[number], days: number) => {
      const w = words[lang];
      const f = formatFor(lang, "berlin");
      return w.toilet.openUntil(w.corner.untilText(f, days * 1440 + EIGHT, TODAY));
    };
    expect(shut("en", 2)).toBe("Listed as shut. It is listed as open from Friday 08:00.");
    expect(shut("fr", 2)).toContain("à partir de vendredi à 08:00.");
    expect(shut("fr", 9)).toContain("à partir du vendredi 8\u00a0janvier à 08:00.");
    expect(open("fr", 9)).toContain("jusqu’au vendredi 8\u00a0janvier à 08:00.");
    expect(open("fr", 1)).toContain("jusqu’à demain à 08:00.");
    expect(shut("es", 2)).toContain("desde las 08:00 del viernes.");
    expect(shut("it", 2)).toContain("dalle 08:00 di venerdì.");
    expect(open("it", 9)).toContain("fino alle 08:00 di venerdì 8 gennaio.");
    expect(shut("de", 2)).toContain("Ab Freitag 08:00\u00a0Uhr ist sie");
  });

  it("follows the city's own clock", () => {
    const f = formatFor("en", "newyork");
    expect(words.en.corner.untilText(f, 2 * 1440 + EIGHT, TODAY)).toBe("Friday 8 am");
    expect(words.en.corner.untilText(f, 9 * 1440 + EIGHT, TODAY)).toBe(
      "Friday, January 8, 8 am",
    );
  });
});
