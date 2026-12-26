import { WORLD } from "../core/types.ts";
import type { Bounds } from "../map/index.ts";
import { mercatorX, mercatorY } from "../map/view.ts";

export type Located = { x: number; y: number } | "outside" | "denied";

/** Asks the browser where the visitor is. The answer stays in the page. */
export function locate(inside: Bounds): Promise<Located> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve("denied");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const x = Math.round(mercatorX(coords.longitude) * WORLD);
        const y = Math.round(mercatorY(coords.latitude) * WORLD);
        const fits = x >= inside.x0 && x <= inside.x1 && y >= inside.y0 && y <= inside.y1;
        resolve(fits ? { x, y } : "outside");
      },
      () => resolve("denied"),
      { timeout: 10_000, maximumAge: 60_000 },
    );
  });
}
