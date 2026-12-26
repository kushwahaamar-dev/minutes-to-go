import type { Ground, Polylines } from "../core/types.ts";

const CHUNK = 32;

/**
 * Edges nobody walks across: the shores of water, and roads cars only. They are grouped so that
 * a short segment can skip nearly all of them.
 */
export class Barriers {
  private readonly xs: Int32Array[] = [];
  private readonly ys: Int32Array[] = [];
  /** Per line, true when its last point joins back to its first. */
  private readonly closed: boolean[] = [];
  /** Per line, per chunk of edges: minx, miny, maxx, maxy. */
  private readonly boxes: Int32Array[] = [];
  private readonly touch: number;
  /** A grid over all the chunks, so that a short segment looks at the few chunks near it. */
  private grid: Grid | null = null;
  private seen = new Int32Array(0);
  private stamp = 0;

  /** `touch`, in map units: a street that ends this close to a road is taken to be on it. */
  constructor(ground: Ground[], roads: Polylines, touch: number) {
    this.touch = touch;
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
        this.add(x, y, true);
      }
    }
    for (let l = 0; l < roads.first.length - 1; l++) {
      const lo = roads.first[l]!;
      const hi = roads.first[l + 1]!;
      if (hi - lo >= 2) this.add(roads.x.slice(lo, hi), roads.y.slice(lo, hi), false);
    }
  }

  private add(x: Int32Array, y: Int32Array, closed: boolean): void {
    const n = x.length;
    const edges = closed ? n : n - 1;
    const chunks = Math.ceil(edges / CHUNK);
    const box = new Int32Array(chunks * 4);
    for (let c = 0; c < chunks; c++) {
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      // An edge runs from point i to the next one, so a chunk's box includes one more point.
      for (let i = c * CHUNK; i <= Math.min(edges, (c + 1) * CHUNK); i++) {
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
    this.closed.push(closed);
    this.boxes.push(box);
    this.grid = null;
  }

  get empty(): boolean {
    return this.xs.length === 0;
  }

  /** Whether the straight walk from one point to another crosses any of them, or ends on a road. */
  crosses(ax: number, ay: number, bx: number, by: number): boolean {
    const grid = (this.grid ??= this.index());
    if (this.seen.length < grid.count) this.seen = new Int32Array(grid.count);
    const stamp = ++this.stamp;
    // a walk that ends on a road, such as a path mapped as starting on a ramp, is across it
    const slack = this.touch;
    const minx = Math.min(ax, bx) - slack;
    const maxx = Math.max(ax, bx) + slack;
    const miny = Math.min(ay, by) - slack;
    const maxy = Math.max(ay, by) + slack;
    const cx0 = grid.cell(minx - grid.x0);
    const cx1 = grid.cell(maxx - grid.x0);
    const cy0 = grid.cell(miny - grid.y0);
    const cy1 = grid.cell(maxy - grid.y0);
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const at = cy * GRID + cx;
        for (let k = grid.start[at]!; k < grid.start[at + 1]!; k++) {
          const id = grid.ids[k]!;
          if (this.seen[id] === stamp) continue;
          this.seen[id] = stamp;
          if (this.chunkCrosses(grid.line[id]!, grid.chunk[id]!, ax, ay, bx, by))
            return true;
        }
      }
    }
    return false;
  }

  /** The same answer by looking at every chunk. The tests hold the grid to it. */
  crossesEverywhere(ax: number, ay: number, bx: number, by: number): boolean {
    for (let r = 0; r < this.boxes.length; r++)
      for (let c = 0; c < this.boxes[r]!.length / 4; c++)
        if (this.chunkCrosses(r, c, ax, ay, bx, by)) return true;
    return false;
  }

  private chunkCrosses(
    r: number,
    c: number,
    ax: number,
    ay: number,
    bx: number,
    by: number,
  ): boolean {
    const slack = this.closed[r]! ? 0 : this.touch;
    const box = this.boxes[r]!;
    if (
      box[4 * c]! > Math.max(ax, bx) + slack ||
      box[4 * c + 2]! < Math.min(ax, bx) - slack ||
      box[4 * c + 1]! > Math.max(ay, by) + slack ||
      box[4 * c + 3]! < Math.min(ay, by) - slack
    )
      return false;
    const x = this.xs[r]!;
    const y = this.ys[r]!;
    const n = x.length;
    const edges = this.closed[r]! ? n : n - 1;
    const from = c * CHUNK;
    for (let i = from; i < Math.min(edges, from + CHUNK); i++) {
      const j = i + 1 === n ? 0 : i + 1;
      if (intersect(ax, ay, bx, by, x[i]!, y[i]!, x[j]!, y[j]!)) return true;
      if (slack > 0 && near(bx, by, x[i]!, y[i]!, x[j]!, y[j]!, slack)) return true;
    }
    return false;
  }

  /** Every chunk in the cells its box (widened by the slack of its line) touches. */
  private index(): Grid {
    let count = 0;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (let r = 0; r < this.boxes.length; r++) {
      const box = this.boxes[r]!;
      for (let c = 0; c < box.length; c += 4) {
        count++;
        x0 = Math.min(x0, box[c]!);
        y0 = Math.min(y0, box[c + 1]!);
        x1 = Math.max(x1, box[c + 2]!);
        y1 = Math.max(y1, box[c + 3]!);
      }
    }
    const slack = this.touch;
    x0 -= slack;
    y0 -= slack;
    const size = Math.max(1, Math.ceil((Math.max(x1 - x0, y1 - y0) + slack + 1) / GRID));
    const cell = (v: number) => Math.min(GRID - 1, Math.max(0, Math.floor(v / size)));
    const line = new Int32Array(count);
    const chunk = new Int32Array(count);
    const cells: number[][] = Array.from({ length: GRID * GRID }, () => []);
    let id = 0;
    for (let r = 0; r < this.boxes.length; r++) {
      const box = this.boxes[r]!;
      for (let c = 0; c < box.length / 4; c++, id++) {
        line[id] = r;
        chunk[id] = c;
        for (
          let cy = cell(box[4 * c + 1]! - slack - y0);
          cy <= cell(box[4 * c + 3]! + slack - y0);
          cy++
        )
          for (
            let cx = cell(box[4 * c]! - slack - x0);
            cx <= cell(box[4 * c + 2]! + slack - x0);
            cx++
          )
            cells[cy * GRID + cx]!.push(id);
      }
    }
    const start = new Int32Array(GRID * GRID + 1);
    for (let k = 0; k < GRID * GRID; k++) start[k + 1] = start[k]! + cells[k]!.length;
    const ids = new Int32Array(start[GRID * GRID]!);
    for (let k = 0; k < GRID * GRID; k++) ids.set(cells[k]!, start[k]!);
    return { x0, y0, cell, start, ids, line, chunk, count };
  }
}

const GRID = 64;

interface Grid {
  x0: number;
  y0: number;
  /** The column or row of a distance from the grid's corner, kept inside the grid. */
  cell(v: number): number;
  start: Int32Array;
  ids: Int32Array;
  line: Int32Array;
  chunk: Int32Array;
  count: number;
}

/** Whether the point is within `d` of the segment c to d. */
function near(
  px: number,
  py: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  reach: number,
): boolean {
  const qx = dx - cx;
  const qy = dy - cy;
  const len2 = qx * qx + qy * qy;
  const t =
    len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - cx) * qx + (py - cy) * qy) / len2));
  return Math.hypot(px - (cx + t * qx), py - (cy + t * qy)) <= reach;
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
