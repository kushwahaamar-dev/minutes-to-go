import type { Day } from "../core/types.ts";

export type Summary =
  | { kind: "none" }
  | { kind: "flat" }
  | { kind: "steady"; until: number }
  | {
      kind: "falls";
      peak: number;
      at: number;
      share: "half" | "twoThirds" | "threeQuarters" | "nineTenths";
    };

/** A fall that starts after this hour is a quiet day with a late end, not a day that falls. */
const EVENING = 21 * 60;

/** What the day does, from the quarter-hour counts: a few figures for one sentence. */
export function summarise(day: Day): Summary {
  const open = day.open;
  const peak = Math.max(...open);
  if (peak === 0) return { kind: "none" };
  const from = open.findIndex((n) => n >= peak * 0.95);
  const below = (share: number) => {
    const q = open.findIndex((n, i) => i > from && n <= peak * share);
    return q < 0 ? null : q;
  };
  const fifth = below(0.8);
  if (fifth === null) return { kind: "flat" };
  if (fifth * 15 >= EVENING) return { kind: "steady", until: fifth * 15 };
  const half = below(0.5) ?? fifth;
  const shut = 1 - open[half]! / peak;
  const share =
    shut >= 0.9
      ? "nineTenths"
      : shut >= 0.75
        ? "threeQuarters"
        : shut >= 0.6
          ? "twoThirds"
          : "half";
  return { kind: "falls", peak: from * 15, at: half * 15, share };
}
