import type { Lang } from "../core/types.ts";
import { en } from "./en/index.ts";
import { status as de } from "./de/status.ts";
import { status as es } from "./es/status.ts";
import { status as fr } from "./fr/status.ts";
import { status as it } from "./it/status.ts";
import { overlay, type Translation } from "./translation.ts";

export type Words = typeof en;

/** What a language says about itself, in its own folder. */
export interface Status {
  /** True when nothing is left out and nothing is left in English. Only then is the language offered. */
  finished: boolean;
  /** Paths of strings that are the same as English on purpose, such as "app.wordmark". */
  same: readonly string[];
}

/** Each language's words are fetched only when somebody asks for that language. */
const FILES: Record<Exclude<Lang, "en">, () => Promise<{ words: Translation }>> = {
  fr: () => import("./fr/index.ts"),
  de: () => import("./de/index.ts"),
  es: () => import("./es/index.ts"),
  it: () => import("./it/index.ts"),
};

const STATUS: Record<Exclude<Lang, "en">, Status> = { fr, de, es, it };

/** Every language the code knows, finished or not. */
export const ALL_LANGUAGES: readonly Lang[] = ["en", "fr", "de", "es", "it"];

/** The languages that are offered: English and each language whose status says finished. */
export const LANGUAGES: Lang[] = ALL_LANGUAGES.filter(
  (l) => l === "en" || STATUS[l].finished,
);

export const statusOf = (lang: Exclude<Lang, "en">): Status => STATUS[lang];

const loaded = new Map<Lang, Words>([["en", en]]);

/** The words of a language, English where it has none yet or has not been fetched. */
export const wordsFor = (lang: Lang): Words => loaded.get(lang) ?? en;

/** Fetches a language's words so that `wordsFor` has them. Resolves at once for English. */
export async function loadWords(lang: Lang): Promise<Words> {
  if (!loaded.has(lang) && lang !== "en") {
    const { words } = await FILES[lang]();
    loaded.set(lang, overlay(en, words));
  }
  return wordsFor(lang);
}

/** What a language wrote itself, without English put in. For the tests and the translators. */
export async function translationOf(lang: Exclude<Lang, "en">): Promise<Translation> {
  return (await FILES[lang]()).words;
}
