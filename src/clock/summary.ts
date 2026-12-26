import type { Day } from "../core/types.ts";

export type Summary =
  | { kind: "none" }
  | { kind: "flat"; low: number; high: number }
  | { kind: "fall" | "rise"; n: number; from: number; to: number };

/** Quarter hours between the two moments a change is measured over: two hours. */
const SPAN = 8;

/** A change smaller than this part of the day's fullest quarter hour is not worth a sentence. */
const WORTH = 0.2;

/** The quarter hours that do not exist on the night the clocks go forward. */
export type Gap = { from: number; to: number } | null;

/**
 * What the day does, in one figure and two times. The evening is what the page is about, so
 * the sentence is the biggest fall over two hours. A day with no such fall gets the biggest
 * rise, and a day with neither is flat, and says how many are listed through it. Among equal changes one that starts on the hour wins,
 * then the earlier one.
 */
export function summarise(day: Day, gap: Gap = null): Summary {
  const open = day.open;
  const peak = Math.max(...open);
  if (peak === 0) return { kind: "none" };
  const exists = (q: number) => !gap || q * 15 < gap.from || q * 15 >= gap.to;
  const best = (sign: 1 | -1) => {
    let found: { n: number; q: number } | null = null;
    for (let q = 0; q + SPAN < 96; q++) {
      if (!exists(q) || !exists(q + SPAN)) continue;
      const n = sign * (open[q]! - open[q + SPAN]!);
      if (n <= 0) continue;
      const better =
        !found || n > found.n || (n === found.n && q % 4 === 0 && found.q % 4 !== 0);
      if (better) found = { n, q };
    }
    return found && found.n >= peak * WORTH ? found : null;
  };
  const fall = best(1);
  if (fall)
    return { kind: "fall", n: fall.n, from: fall.q * 15, to: (fall.q + SPAN) * 15 };
  const rise = best(-1);
  if (rise)
    return { kind: "rise", n: rise.n, from: rise.q * 15, to: (rise.q + SPAN) * 15 };
  const seen = Array.from(open).filter((_, q) => exists(q));
  return { kind: "flat", low: Math.min(...seen), high: peak };
}
