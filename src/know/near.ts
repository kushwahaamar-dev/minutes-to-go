import type { Streets } from "../core/types.ts";
import { metresPerUnit, project } from "../engine/geo.ts";

/** Streets farther than this from a toilet are not called near it. */
const FARTHEST_METRES = 1000;
const CELL_METRES = 120;

/**
 * The street nearest to a place, by name, from the city's own street file. Built once for a city:
 * every stretch of a named street goes into the grid cells it passes through.
 */
export class NearStreets {
  private readonly cells = new Map<number, number[]>();
  private readonly segments: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    name: number;
  }[] = [];
  private readonly cell: number;
  private readonly columns: number;

  private readonly streets: Streets;

  constructor(streets: Streets) {
    this.streets = streets;
    const { lines } = streets;
    const mid = streets.joints.y[0] ?? 0;
    this.cell = Math.round(CELL_METRES / metresPerUnit(mid));
    this.columns = Math.ceil(2 ** 30 / this.cell);
    for (let i = 0; i < lines.a.length; i++) {
      const name = lines.name[i]!;
      if (name === 0) continue;
      for (let p = lines.first[i]!; p < lines.first[i + 1]! - 1; p++) {
        const s = {
          x1: lines.x[p]!,
          y1: lines.y[p]!,
          x2: lines.x[p + 1]!,
          y2: lines.y[p + 1]!,
          name,
        };
        const at = this.segments.push(s) - 1;
        const [c0, c1] = [
          Math.floor(Math.min(s.x1, s.x2) / this.cell),
          Math.floor(Math.max(s.x1, s.x2) / this.cell),
        ];
        const [r0, r1] = [
          Math.floor(Math.min(s.y1, s.y2) / this.cell),
          Math.floor(Math.max(s.y1, s.y2) / this.cell),
        ];
        for (let r = r0; r <= r1; r++)
          for (let c = c0; c <= c1; c++) {
            const key = r * this.columns + c;
            const list = this.cells.get(key);
            if (list) list.push(at);
            else this.cells.set(key, [at]);
          }
      }
    }
  }

  /** The name of the nearest named street within a kilometre, or null. */
  of(lon: number, lat: number): string | null {
    const [x, y] = project(lon, lat);
    const perUnit = metresPerUnit(y);
    const c = Math.floor(x / this.cell);
    const r = Math.floor(y / this.cell);
    const rings = Math.ceil(FARTHEST_METRES / CELL_METRES);
    let best = -1;
    let bestD2 = Infinity;
    for (let ring = 0; ring <= rings; ring++) {
      for (let dr = -ring; dr <= ring; dr++)
        for (let dc = -ring; dc <= ring; dc++) {
          if (Math.max(Math.abs(dr), Math.abs(dc)) !== ring) continue;
          for (const at of this.cells.get((r + dr) * this.columns + c + dc) ?? []) {
            const s = this.segments[at]!;
            const d2 = distance2(x, y, s);
            if (d2 < bestD2) {
              bestD2 = d2;
              best = at;
            }
          }
        }
      // Everything in the next ring is at least this far away.
      if (best >= 0 && Math.sqrt(bestD2) * perUnit <= ring * CELL_METRES) break;
    }
    if (best < 0 || Math.sqrt(bestD2) * perUnit > FARTHEST_METRES) return null;
    return this.streets.names[this.segments[best]!.name] ?? null;
  }
}

function distance2(
  x: number,
  y: number,
  s: { x1: number; y1: number; x2: number; y2: number },
): number {
  const dx = s.x2 - s.x1;
  const dy = s.y2 - s.y1;
  const len2 = dx * dx + dy * dy;
  const u =
    len2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - s.x1) * dx + (y - s.y1) * dy) / len2));
  const px = s.x1 + u * dx - x;
  const py = s.y1 + u * dy - y;
  return px * px + py * py;
}
