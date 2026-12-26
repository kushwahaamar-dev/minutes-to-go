import type { Ground } from "../core/types.ts";

const CHUNK = 32;

/** The edges of all water, grouped so that a short segment can skip nearly all of them. */
export class Water {
  private readonly xs: Int32Array[] = [];
  private readonly ys: Int32Array[] = [];
  /** Per ring, per chunk of edges: minx, miny, maxx, maxy. */
  private readonly boxes: Int32Array[] = [];

  constructor(ground: Ground[]) {
    for (const g of ground) {
      if (g.kind !== "water") continue;
      for (const ring of g.rings) {
        const n = ring.length / 2;
        if (n < 2) continue;
        const x = new Int32Array(n);
        const y = new Int32Array(n);
        for (let i = 0; i < n; i++) {
          x[i] = ring[2 * i]!;
          y[i] = ring[2 * i + 1]!;
        }
        const chunks = Math.ceil(n / CHUNK);
        const box = new Int32Array(chunks * 4);
        for (let c = 0; c < chunks; c++) {
          let x0 = Infinity;
          let y0 = Infinity;
          let x1 = -Infinity;
          let y1 = -Infinity;
          // An edge runs from point i to the next one, so a chunk's box includes one more point.
          for (let i = c * CHUNK; i <= Math.min(n, (c + 1) * CHUNK); i++) {
            const p = i % n;
            x0 = Math.min(x0, x[p]!);
            x1 = Math.max(x1, x[p]!);
            y0 = Math.min(y0, y[p]!);
            y1 = Math.max(y1, y[p]!);
          }
          box.set([x0, y0, x1, y1], c * 4);
        }
        this.xs.push(x);
        this.ys.push(y);
        this.boxes.push(box);
      }
    }
  }

  get empty(): boolean {
    return this.xs.length === 0;
  }

  /** Whether the straight walk from one point to another crosses the edge of any water. */
  crosses(ax: number, ay: number, bx: number, by: number): boolean {
    const minx = Math.min(ax, bx);
    const maxx = Math.max(ax, bx);
    const miny = Math.min(ay, by);
    const maxy = Math.max(ay, by);
    for (let r = 0; r < this.xs.length; r++) {
      const box = this.boxes[r]!;
      const x = this.xs[r]!;
      const y = this.ys[r]!;
      const n = x.length;
      for (let c = 0; c < box.length; c += 4) {
        if (
          box[c]! > maxx ||
          box[c + 2]! < minx ||
          box[c + 1]! > maxy ||
          box[c + 3]! < miny
        )
          continue;
        const from = (c / 4) * CHUNK;
        for (let i = from; i < Math.min(n, from + CHUNK); i++) {
          const j = i + 1 === n ? 0 : i + 1;
          if (intersect(ax, ay, bx, by, x[i]!, y[i]!, x[j]!, y[j]!)) return true;
        }
      }
    }
    return false;
  }
}

/**
 * Whether the walk a to b crosses the edge c to d. A walk that ends on the shore does not
 * cross it. A walk through a corner of the shore crosses exactly one of the two edges that
 * meet there, because a point on the line counts as lying on one side only.
 */
function intersect(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
): boolean {
  const qx = dx - cx;
  const qy = dy - cy;
  const d3 = qx * (ay - cy) - qy * (ax - cx);
  const d4 = qx * (by - cy) - qy * (bx - cx);
  if (!((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return false;
  const px = bx - ax;
  const py = by - ay;
  const d1 = px * (cy - ay) - py * (cx - ax);
  const d2 = px * (dy - ay) - py * (dx - ax);
  return d1 > 0 !== d2 > 0;
}
