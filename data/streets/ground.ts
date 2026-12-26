import { QUANTUM } from "../../src/city/sections.ts";
import type { Ground } from "../../src/core/types.ts";
import { mercator } from "./geo.ts";
import type { GroundIn } from "./source.ts";

/** Land, water and green as rings of whole numbers, one entry per polygon. */
export function groundOf(input: GroundIn[]): Ground[] {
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
        if (pts.length >= 8) rings.push(Int32Array.from(pts));
        else if (rings.length === 0) break;
      }
      if (rings.length) out.push({ kind: g.kind, rings });
    }
  }
  return out;
}
