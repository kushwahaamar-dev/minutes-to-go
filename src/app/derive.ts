import type { Network, Streets } from "../core/types.ts";
import { boundsOf } from "../map/geometry.ts";
import type { Bounds } from "../map/index.ts";

/** Indexes of the toilets on the city's own list that count: urinal-only entries are left out. */
export const listedIndexes = (network: Network): number[] =>
  network.toilets.flatMap((t, i) => (t.from === "list" && !t.urinalOnly ? [i] : []));

export const cityBounds = (streets: Streets): Bounds =>
  boundsOf(streets.joints.x, streets.joints.y);
