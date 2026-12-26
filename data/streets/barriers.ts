import { QUANTUM } from "../../src/city/sections.ts";
import { simplifyIndexes } from "../../src/city/simplify.ts";
import type { Polylines } from "../../src/core/types.ts";
import { mercator } from "./geo.ts";
import { CARS_ONLY, classify, isDropped, layerOf } from "./rules.ts";
import type { OsmWay } from "./source.ts";

/** Metres a line may move when it is simplified. */
const TOLERANCE = 3;
/** Lines this far outside the border's box are left out: no toilet inside reaches them. */
const MARGIN = 100;

const snap = (v: number): number => Math.round(v / QUANTUM) * QUANTUM;

/**
 * Motorways and other roads cars only, at ground level. Nobody walks along them, and a toilet
 * on one side is no use to a street on the other. Ways on a bridge or in a tunnel pass over or
 * under people, so they are left out. `bounds` is the border's box in map units.
 */
export function barriersOf(
  ways: OsmWay[],
  mpu: number,
  bounds: [number, number, number, number] | null,
): Polylines {
  const first = [0];
  const x: number[] = [];
  const y: number[] = [];
  const room = MARGIN / mpu;
  const near = (px: number, py: number) =>
    !bounds ||
    (px >= bounds[0] - room &&
      px <= bounds[2] + room &&
      py >= bounds[1] - room &&
      py <= bounds[3] + room);
  const put = (px: number[], py: number[]) => {
    if (px.length < 2) return;
    for (const k of simplifyIndexes(px, py, TOLERANCE / mpu)) {
      x.push(px[k]!);
      y.push(py[k]!);
    }
    first.push(x.length);
  };
  for (const w of ways) {
    const v = classify(w.tags);
    if (!isDropped(v) || v.drop !== CARS_ONLY || layerOf(w.tags) !== 0) continue;
    const at = w.xy.map(([lon, lat]) => mercator(lon, lat));
    const close = at.map(([mx, my]) => near(mx, my));
    // a point just outside is kept when its neighbour is inside, so the segment between them stays
    let px: number[] = [];
    let py: number[] = [];
    at.forEach(([mx, my], i) => {
      if (close[i - 1] || close[i] || close[i + 1]) {
        px.push(snap(mx));
        py.push(snap(my));
      } else {
        put(px, py);
        px = [];
        py = [];
      }
    });
    put(px, py);
  }
  return { first: Uint32Array.from(first), x: Int32Array.from(x), y: Int32Array.from(y) };
}
