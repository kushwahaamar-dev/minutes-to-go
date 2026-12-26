import { WORLD, type Streets } from "../core/types.ts";
import { mercatorX, mercatorY } from "../map/view.ts";

/** Why a position could not be used. */
export type Refused = "outside" | "denied" | "unavailable" | "slow" | "rough" | "wrong";

export type Located = { x: number; y: number } | Refused;

/** A position more than this far from every street we have is not in the city. */
const OUTSIDE_METRES = 300;
/** A position that is only known to within more than this is no use for a corner. */
const ROUGH_METRES = 1000;
const WAIT_MS = 12_000;

/** What a position means in this city: a place on its streets, or the reason it does not. */
export function placeInCity(
  streets: Streets,
  lat: number,
  lon: number,
  accuracy: number,
): Located {
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return "wrong";
  const x = Math.round(mercatorX(lon) * WORLD);
  const y = Math.round(mercatorY(lat) * WORLD);
  const { x: jx, y: jy } = streets.joints;
  const unitsPerMetre = WORLD / (40075016.686 * Math.cos((lat * Math.PI) / 180));
  const limit = (OUTSIDE_METRES * unitsPerMetre) ** 2;
  let nearest = Infinity;
  for (let i = 0; i < jx.length; i++) {
    const d = (jx[i]! - x) ** 2 + (jy[i]! - y) ** 2;
    if (d < nearest) nearest = d;
  }
  if (nearest > limit) return "outside";
  if (accuracy > ROUGH_METRES) return "rough";
  return { x, y };
}

/** Where the device says it is. It stays in the page. */
export interface Fix {
  lat: number;
  lon: number;
  /** Metres. */
  accuracy: number;
}

/** Asks the browser where the visitor is. The answer stays in the page. */
export function position(): Promise<Fix | Refused> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve("unavailable");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({
          lat: coords.latitude,
          lon: coords.longitude,
          accuracy: coords.accuracy,
        }),
      (e) =>
        resolve(
          e.code === e.PERMISSION_DENIED
            ? "denied"
            : e.code === e.TIMEOUT
              ? "slow"
              : "unavailable",
        ),
      { timeout: WAIT_MS, maximumAge: 60_000 },
    );
  });
}
