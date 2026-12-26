import type { Need } from "../core/types.ts";
import type { Marks } from "./marks.ts";
import type { Camera } from "./view.ts";

/** Tells whoever listens when the part of the map in view has nothing within reach of a toilet listed as open. */
export function emptiness() {
  const handlers = new Set<(empty: boolean) => void>();
  let last = false;
  return {
    on(handler: (empty: boolean) => void) {
      handlers.add(handler);
      return () => handlers.delete(handler);
    },
    look(marks: Marks, cam: Camera, need: Need | undefined) {
      if (!need) return;
      const empty = !marks.openReaches(cam, need.minutes * 60 * need.pace);
      if (empty === last) return;
      last = empty;
      for (const handler of handlers) handler(empty);
    },
  };
}
