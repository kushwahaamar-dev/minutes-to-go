import { createContext } from "preact";
import { useContext } from "preact/hooks";
import type { Lang } from "../core/types.ts";
import { regionFrom } from "./choose.ts";
import { formatFor, type Format } from "./format.ts";
import { wordsFor, type Words } from "./languages.ts";

export interface Speech {
  w: Words;
  f: Format;
}

/** The visitor's country, from the browser. Not known on the server or where the browser gives none. */
const region = () =>
  typeof navigator === "undefined" ? undefined : regionFrom(navigator.languages ?? []);

/** The words of a language, and the figures of that language in a city, in the visitor's units. */
export const speech = (lang: Lang, city: string): Speech => ({
  w: wordsFor(lang),
  f: formatFor(lang, city, region()),
});

export const SpeechContext = createContext<Speech>(speech("en", ""));

/** The words and the number format of the page's language and city. */
export const useSpeech = () => useContext(SpeechContext);
