/** A piece of a sentence: plain words, or a name that is in the language of the city. */
export type Part = string | { name: string };

const OPEN = "\u0001";
const CLOSE = "\u0002";

/** Stands in a sentence where name number `i` goes, until the sentence is cut into its pieces. */
export const marker = (i: number) => `${OPEN}${i}${CLOSE}`;

/** A sentence in which names stand as markers, cut into its words and its names. */
export function cut(text: string, names: readonly string[]): Part[] {
  return text
    .split(new RegExp(`${OPEN}(\\d+)${CLOSE}`))
    .map((piece, i) => (i % 2 === 1 ? { name: names[Number(piece)]! } : piece))
    .filter((piece) => piece !== "");
}

/**
 * What words say with names in them, as pieces. The words are called with markers and cut at
 * them, so whatever order a language puts the names in is kept.
 */
export const say = (words: (...names: string[]) => string, names: string[]): Part[] =>
  cut(words(...names.map((_, i) => marker(i))), names);

/** The pieces as plain text. */
export const plain = (parts: Part[]): string =>
  parts.map((p) => (typeof p === "string" ? p : p.name)).join("");
