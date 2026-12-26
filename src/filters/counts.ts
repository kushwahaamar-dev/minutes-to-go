import type { State, Toilet } from "../core/types.ts";

export type Filter = "stepFree" | "free" | "baby";
export type Wants = Record<Filter, boolean>;

/** How many toilets are listed as open when these are asked for, as the engine counts them. */
function listedOpen(toilets: readonly Toilet[], states: readonly State[], wants: Wants) {
  let n = 0;
  for (let i = 0; i < toilets.length; i++) {
    const t = toilets[i]!;
    if (t.urinalOnly || states[i] !== "open") continue;
    // A toilet whose list does not say is not listed as open for someone who needs it.
    const fits = (wanted: boolean, has: boolean | null) => !wanted || has === true;
    if (
      fits(wants.stepFree, t.stepFree) &&
      fits(wants.free, t.free) &&
      fits(wants.baby, t.baby)
    )
      n++;
  }
  return n;
}

const FILTERS: readonly Filter[] = ["stepFree", "free", "baby"];

/**
 * The filters whose answer the city's own list never gives: not one of its entries says yes or no.
 * Asking for them would turn the list's silence into "none", so they cannot be asked for.
 */
export function silentFilters(toilets: readonly Toilet[]): Filter[] {
  const said = new Set<Filter>();
  for (const t of toilets) {
    if (t.from !== "list") continue;
    for (const filter of FILTERS) if (t[filter] !== null) said.add(filter);
    if (said.size === FILTERS.length) return [];
  }
  return FILTERS.filter((f) => !said.has(f));
}

export interface FilterCount {
  /** Listed as open if this is asked for, the others staying as they are. */
  on: number;
  /** And if it is not. */
  off: number;
}

/** What each filter would do to the count at this moment, before it is chosen. */
export function filterCounts(
  toilets: readonly Toilet[],
  states: readonly State[],
  wants: Wants,
): Record<Filter, FilterCount> {
  const count = (filter: Filter): FilterCount => ({
    on: listedOpen(toilets, states, { ...wants, [filter]: true }),
    off: listedOpen(toilets, states, { ...wants, [filter]: false }),
  });
  return { stepFree: count("stepFree"), free: count("free"), baby: count("baby") };
}
