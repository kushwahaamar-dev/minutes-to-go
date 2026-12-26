import type { Toilet, ToiletKind } from "../core/types.ts";
import type { Format } from "../words/format.ts";
import type { Words } from "../words/languages.ts";

/** How many of these toilets are of each kind of place, the most first. */
export function kindCounts(
  toilets: readonly Toilet[],
): { kind: ToiletKind; n: number }[] {
  const n = new Map<ToiletKind, number>();
  for (const t of toilets) n.set(t.kind, (n.get(t.kind) ?? 0) + 1);
  return [...n]
    .map(([kind, count]) => ({ kind, n: count }))
    .sort((a, b) => b.n - a.n || (a.kind < b.kind ? -1 : 1));
}

/**
 * What kind of places the toilets are, worked out from them: "7 of the 15 are at petrol stations."
 * With `all`, the other kinds follow so that the figures add up. Null when there are none.
 */
export function kindsSentence(
  f: Format,
  w: Words,
  toilets: readonly Toilet[],
  all = true,
): string | null {
  const counts = kindCounts(toilets);
  if (counts.length === 0) return null;
  const k = w.know.kinds;
  const [top, ...rest] = counts;
  const lead = k.lead(f, top!.n, toilets.length, w.know.places[top!.kind]);
  if (!all || rest.length === 0) return lead;
  return `${lead} ${k.rest(rest.map((c) => k.part(f, c.n, w.know.places[c.kind])).join(", "))}`;
}
