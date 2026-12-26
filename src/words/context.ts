import { createContext } from "preact";
import { useContext } from "preact/hooks";
import { formatFor, wordsFor, type Format, type Words } from "./index.ts";

export interface Speech {
  w: Words;
  f: Format;
}

export const speech = (lang: Parameters<typeof wordsFor>[0], city: string): Speech => ({
  w: wordsFor(lang),
  f: formatFor(lang, city),
});

export const SpeechContext = createContext<Speech>(speech("en", ""));

/** The words and the number format of the page's language and city. */
export const useSpeech = () => useContext(SpeechContext);
