import type { Lang } from "../core/types.ts";
import { ALL_LANGUAGES, LANGUAGES } from "./languages.ts";

const code = (tag: string): string => tag.slice(0, 2).toLowerCase();

/** The language at the start of an address, and the path without it: "/de/berlin" is German and "/berlin". */
export function splitLanguage(
  path: string,
  offered: readonly Lang[] = LANGUAGES,
): { lang: Lang | null; path: string } {
  const m = /^\/([a-z]{2})(?=\/|$)/.exec(path);
  const lang = m && ALL_LANGUAGES.find((l) => l === m[1]);
  if (!lang || lang === "en" || !offered.includes(lang)) return { lang: null, path };
  return { lang, path: path.slice(3) || "/" };
}

/** The address of a page in a language. English has none: it is the address without a language. */
export const withLanguage = (lang: Lang, path: string): string =>
  lang === "en" ? path : `/${lang}${path === "/" ? "" : path}`;

/** The first language of the browser's list that is offered, else English. */
export function fromBrowser(
  tags: readonly string[],
  offered: readonly Lang[] = LANGUAGES,
): Lang {
  for (const tag of tags) {
    const lang = ALL_LANGUAGES.find((l) => l === code(tag));
    if (lang && offered.includes(lang)) return lang;
  }
  return "en";
}

/**
 * The visitor's own country, from the first language tag of the browser that has one ("en-US"
 * is US, "en" is not known). Distances use it.
 */
export function regionFrom(tags: readonly string[]): string | undefined {
  for (const tag of tags) {
    try {
      const region = new Intl.Locale(tag).region;
      if (region) return region;
    } catch {
      // a tag that is not one says nothing
    }
  }
  return undefined;
}
