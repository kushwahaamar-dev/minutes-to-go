import type { Need } from "../core/types.ts";
import { WORLD } from "../core/types.ts";
import { unitsPerMetre } from "./framing.ts";
import type { Insets } from "./host.ts";
import type { Marks } from "./marks.ts";
import { latOfY, unproject, type Camera } from "./view.ts";

/** What a view with nothing listed as open in it has to say: how many there are, and the nearest. */
export interface Nothing {
  /** Toilets listed as open in the whole city. */
  count: number;
  nearest: {
    /** An index into `Network.toilets`. */
    toilet: number;
    metres: number;
    /** The way to it, 0 to 7 from north, clockwise: north, north-east and so on. */
    octant: number;
  } | null;
}

const same = (a: Nothing | null, b: Nothing | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.count === b.count &&
    a.nearest?.toilet === b.nearest?.toilet &&
    a.nearest?.octant === b.nearest?.octant &&
    Math.round((a.nearest?.metres ?? 0) / 100) ===
      Math.round((b.nearest?.metres ?? 0) / 100));

/** The middle of the part of the map nothing covers, in world units. */
const middle = (cam: Camera, insets: Insets) =>
  unproject(
    cam,
    (insets.left + cam.width - insets.right) / 2,
    (insets.top + cam.height - insets.bottom) / 2,
  );

/** Tells whoever listens when the part of the map in view has nothing within reach of a toilet listed as open, and where the nearest one is. */
export function emptiness() {
  const handlers = new Set<(nothing: Nothing | null) => void>();
  let last: Nothing | null = null;
  return {
    on(handler: (nothing: Nothing | null) => void) {
      handlers.add(handler);
      return () => handlers.delete(handler);
    },
    look(marks: Marks, cam: Camera, need: Need | undefined, insets: Insets) {
      if (!need) return;
      let next: Nothing | null = null;
      if (!marks.openReaches(cam, need.minutes * 60 * need.pace)) {
        const [x, y] = middle(cam, insets);
        const found = marks.nearestOpen(x, y);
        const perMetre = unitsPerMetre(latOfY(y / WORLD));
        next = {
          count: marks.openOnes().length,
          nearest: found
            ? {
                toilet: found.index,
                metres: Math.hypot(found.x - x, found.y - y) / perMetre,
                octant:
                  (Math.round((Math.atan2(found.x - x, y - found.y) / Math.PI) * 4) + 8) %
                  8,
              }
            : null,
        };
      }
      if (same(next, last)) return;
      last = next;
      for (const handler of handlers) handler(next);
    },
  };
}
