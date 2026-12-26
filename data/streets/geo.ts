import { WORLD } from "../../src/core/types.ts";

const EARTH = 40075016.686;

export function mercator(lon: number, lat: number): [number, number] {
  const x = ((lon + 180) / 360) * WORLD;
  const s = Math.sin((lat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * WORLD;
  return [x, y];
}

/** Metres in one world unit at height y. */
export function metresPerUnit(y: number): number {
  return EARTH / WORLD / Math.cosh(Math.PI * (1 - (2 * y) / WORLD));
}

export function lengthMetres(x: ArrayLike<number>, y: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 1; i < x.length; i++) {
    const d = Math.hypot(x[i]! - x[i - 1]!, y[i]! - y[i - 1]!);
    sum += d * metresPerUnit((y[i]! + y[i - 1]!) / 2);
  }
  return sum;
}

/** Closest point on the segment p-q to (px, py): its distance and where along p-q (0 to 1). */
export function toSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): { d: number; t: number } {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t =
    len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return { d: Math.hypot(px - (ax + t * dx), py - (ay + t * dy)), t };
}

/** Where two segments cross, as the distance along the first (0 to 1), or null. Touching at an end counts. */
export function crossAt(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
): number | null {
  const rx = bx - ax;
  const ry = by - ay;
  const sx = dx - cx;
  const sy = dy - cy;
  const den = rx * sy - ry * sx;
  if (den === 0) return null;
  const t = ((cx - ax) * sy - (cy - ay) * sx) / den;
  const u = ((cx - ax) * ry - (cy - ay) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
}

/** Whether a point lies inside rings that together make polygons and holes (even-odd). */
export function inside(
  rings: { x: number[]; y: number[] }[],
  px: number,
  py: number,
): boolean {
  let yes = false;
  for (const r of rings) {
    const n = r.x.length;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const yi = r.y[i]!;
      const yj = r.y[j]!;
      if (
        yi > py !== yj > py &&
        px < ((r.x[j]! - r.x[i]!) * (py - yi)) / (yj - yi) + r.x[i]!
      )
        yes = !yes;
    }
  }
  return yes;
}

/** Position along a Hilbert curve over a 2^20 grid, so that nearby points get nearby numbers. */
export function hilbert(x: number, y: number): number {
  let gx = Math.max(0, Math.min(2 ** 20 - 1, Math.floor(x / 1024)));
  let gy = Math.max(0, Math.min(2 ** 20 - 1, Math.floor(y / 1024)));
  let d = 0;
  for (let s = 2 ** 19; s > 0; s = Math.floor(s / 2)) {
    const rx = (gx & s) > 0 ? 1 : 0;
    const ry = (gy & s) > 0 ? 1 : 0;
    d += s * s * ((3 * rx) ^ ry);
    if (ry === 0) {
      if (rx === 1) {
        gx = 2 ** 20 - 1 - gx;
        gy = 2 ** 20 - 1 - gy;
      }
      const t = gx;
      gx = gy;
      gy = t;
    }
  }
  return d;
}

/** A hash grid of segments: ask which segments lie near a point or box. */
export class SegmentGrid {
  private cells = new Map<number, number[]>();
  readonly size: number;
  constructor(size: number) {
    this.size = size;
  }

  private key(cx: number, cy: number): number {
    return cx * 1048576 + cy;
  }

  add(id: number, x0: number, y0: number, x1: number, y1: number): void {
    const lox = Math.floor(Math.min(x0, x1) / this.size);
    const hix = Math.floor(Math.max(x0, x1) / this.size);
    const loy = Math.floor(Math.min(y0, y1) / this.size);
    const hiy = Math.floor(Math.max(y0, y1) / this.size);
    for (let cx = lox; cx <= hix; cx++)
      for (let cy = loy; cy <= hiy; cy++) {
        const k = this.key(cx, cy);
        const list = this.cells.get(k);
        if (list) list.push(id);
        else this.cells.set(k, [id]);
      }
  }

  /** Ids in cells touching the box, each at most once. */
  near(x0: number, y0: number, x1: number, y1: number): number[] {
    const seen = new Set<number>();
    const lox = Math.floor(Math.min(x0, x1) / this.size);
    const hix = Math.floor(Math.max(x0, x1) / this.size);
    const loy = Math.floor(Math.min(y0, y1) / this.size);
    const hiy = Math.floor(Math.max(y0, y1) / this.size);
    for (let cx = lox; cx <= hix; cx++)
      for (let cy = loy; cy <= hiy; cy++)
        for (const id of this.cells.get(this.key(cx, cy)) ?? []) seen.add(id);
    return [...seen];
  }
}
