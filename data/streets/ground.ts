import { QUANTUM } from "../../src/city/sections.ts";
import type { Ground } from "../../src/core/types.ts";
import { simplifyIndexes } from "../../src/city/simplify.ts";
import { mercator } from "./geo.ts";
import type { GroundIn } from "./source.ts";

/** Land, water and green as rings of whole numbers, one entry per polygon. */
export function groundOf(input: GroundIn[], mpu: number): Ground[] {
  const tolerance = { land: 4, water: 6, green: 12, border: 0 };
  const smallest = { land: 5000, water: 5000, green: 20000, border: 0 };
  const out: Ground[] = [];
  for (const g of input) {
    if (g.kind === "border") continue;
    for (const poly of g.polys) {
      const rings: Int32Array[] = [];
      for (const ring of poly) {
        const pts: number[] = [];
        for (const [lon, lat] of ring) {
          const [x, y] = mercator(lon, lat);
          const sx = Math.round(x / QUANTUM) * QUANTUM;
          const sy = Math.round(y / QUANTUM) * QUANTUM;
          const n = pts.length;
          if (n >= 2 && pts[n - 2] === sx && pts[n - 1] === sy) continue;
          pts.push(sx, sy);
        }
        const n = pts.length / 2;
        const xs = Array.from({ length: n }, (_, i) => pts[2 * i]!);
        const ys = Array.from({ length: n }, (_, i) => pts[2 * i + 1]!);
        const keep = simplifyIndexes(xs, ys, tolerance[g.kind] / mpu);
        const area = Math.abs(shoelace(xs, ys)) * mpu * mpu;
        const first = rings.length === 0;
        if (first && area < smallest[g.kind]) break;
        if (keep.length >= 4)
          rings.push(Int32Array.from(keep.flatMap((k) => [xs[k]!, ys[k]!])));
        else if (rings.length === 0) break;
      }
      if (rings.length) out.push({ kind: g.kind, rings });
    }
  }
  return out;
}

function shoelace(x: number[], y: number[]): number {
  let sum = 0;
  for (let i = 0, j = x.length - 1; i < x.length; j = i++)
    sum += (x[j]! + x[i]!) * (y[j]! - y[i]!);
  return sum / 2;
}
