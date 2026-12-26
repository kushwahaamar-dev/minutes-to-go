import { WORLD } from "../core/types.ts";
import type { Bounds } from "./index.ts";
import { latOfY, mercatorX, mercatorY } from "./view.ts";

/** World units in one metre at this latitude. */
const unitsPerMetre = (lat: number) =>
  WORLD / (40075016.686 * Math.cos((lat * Math.PI) / 180));

/** A square of `metres` across, round a point. */
export function around(lon: number, lat: number, metres: number): Bounds {
  const x = mercatorX(lon) * WORLD;
  const y = mercatorY(lat) * WORLD;
  const half = (metres / 2) * unitsPerMetre(lat);
  return { x0: x - half, y0: y - half, x1: x + half, y1: y + half };
}

/** The box that holds all points, at least `least` metres across so that a corner next to a toilet is not zoomed to the pavement. */
export function holding(points: { x: number; y: number }[], least: number): Bounds {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const b = {
    x0: Math.min(...xs),
    y0: Math.min(...ys),
    x1: Math.max(...xs),
    y1: Math.max(...ys),
  };
  const lat = latOfY((b.y0 + b.y1) / 2 / WORLD);
  const min = least * unitsPerMetre(lat);
  for (const [lo, hi] of [
    ["x0", "x1"],
    ["y0", "y1"],
  ] as const) {
    const missing = min - (b[hi] - b[lo]);
    if (missing > 0) {
      b[lo] -= missing / 2;
      b[hi] += missing / 2;
    }
  }
  return b;
}
