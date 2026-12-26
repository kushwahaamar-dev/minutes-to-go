import type { Network } from "../core/types.ts";

/** Indexes of the toilets on the city's own list that count: urinal-only entries are left out. */
export const listedIndexes = (network: Network): number[] =>
  network.toilets.flatMap((t, i) => (t.from === "list" && !t.urinalOnly ? [i] : []));
