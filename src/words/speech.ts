import type { Lang } from "../core/types.ts";
import { regionFrom } from "./choose.ts";
import { formatFor, type Format } from "./format.ts";
import { wordsFor, type Words } from "./languages.ts";

/** The words of a page and the way it writes figures: everything a part needs to say something. */
export interface Speech {
  lang: Lang;
  w: Words;
  f: Format;
}

/** The visitor's country, from the browser. Not known when the build writes a page (Node has a navigator too, with the machine's language) or where the browser gives none. */
const region = () =>
  typeof window === "undefined" ? undefined : regionFrom(navigator.languages ?? []);

/** The words of a language, and the figures of that language in a city, in the visitor's units. */
export const speech = (lang: Lang, city: string): Speech => ({
  lang,
  w: wordsFor(lang),
  f: formatFor(lang, city, region()),
});
