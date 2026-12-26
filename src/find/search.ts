import type { Spot } from "../core/types.ts";

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Places whose name starts with what was typed first, then those with a word that does, then the rest. At most `limit`. */
export function search(spots: readonly Spot[], query: string, limit = 8): Spot[] {
  const q = plain(query.slice(0, 80));
  if (q.length < 2) return [];
  const starts: Spot[] = [];
  const words: Spot[] = [];
  const inside: Spot[] = [];
  for (const spot of spots) {
    const name = plain(spot.text);
    if (name.startsWith(q)) starts.push(spot);
    else if (name.includes(` ${q}`)) words.push(spot);
    else if (name.includes(q)) inside.push(spot);
    if (starts.length >= limit) break;
  }
  return [...starts, ...words, ...inside].slice(0, limit);
}
