import type { Streets } from "../core/types.ts";
import { QUANTUM, type Coarse } from "./sections.ts";
import { simplifyIndexes } from "./simplify.ts";

/** In world units: about 20 m for the ground and 16 m for the roads. */
const GROUND_TOLERANCE = 800;
const ROAD_TOLERANCE = 700;
/** Ground whose outside is narrower than this (world units, about 300 m) is left out. */
const GROUND_SMALLEST = 10000;
const COARSE_RANK = 1;

const snap = (v: number): number => Math.round(v / QUANTUM) * QUANTUM;

export function makeCoarse(s: Streets): Coarse {
  const ground = s.ground.flatMap((g) => {
    const rings: Int32Array[] = [];
    for (const ring of g.rings) {
      const n = ring.length / 2;
      const xs = new Float64Array(n);
      const ys = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        xs[i] = ring[2 * i]!;
        ys[i] = ring[2 * i + 1]!;
      }
      const keep = simplifyIndexes(xs, ys, GROUND_TOLERANCE);
      const wide =
        rings.length > 0 ||
        Math.max(...xs) - Math.min(...xs) >= GROUND_SMALLEST ||
        Math.max(...ys) - Math.min(...ys) >= GROUND_SMALLEST;
      if (keep.length < 4 || !wide) {
        if (rings.length === 0) return [];
        continue;
      }
      const out = new Int32Array(2 * keep.length);
      keep.forEach((k, j) => {
        out[2 * j] = snap(xs[k]!);
        out[2 * j + 1] = snap(ys[k]!);
      });
      rings.push(out);
    }
    return [{ kind: g.kind, rings }];
  });

  const L = s.lines;
  const first: number[] = [0];
  const x: number[] = [];
  const y: number[] = [];
  for (let i = 0; i < L.a.length; i++) {
    if (L.kind[i] !== 1) continue;
    const lo = L.first[i]!;
    const hi = L.first[i + 1]!;
    const xs = L.x.subarray(lo, hi);
    const ys = L.y.subarray(lo, hi);
    for (const k of simplifyIndexes(xs, ys, ROAD_TOLERANCE)) {
      x.push(xs[k]!);
      y.push(ys[k]!);
    }
    first.push(x.length);
  }
  return {
    city: s.city,
    made: s.made,
    ground,
    roads: {
      first: Uint32Array.from(first),
      x: Int32Array.from(x),
      y: Int32Array.from(y),
    },
    labels: s.labels.filter((l) => l.rank <= COARSE_RANK),
  };
}
