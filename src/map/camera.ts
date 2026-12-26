import type { Host } from "./host.ts";
import type { View } from "./view.ts";

/** Moves are short: long enough to follow, short enough never to be waited for. */
export const EASE_MS = 450;

/** Takes the camera to a view: eased, or at once for someone who asked for less motion. */
export function moveTo(host: Pick<Host, "jump" | "ease">, view: View, reduced: boolean) {
  if (reduced) host.jump(view);
  else host.ease(view, EASE_MS);
}
