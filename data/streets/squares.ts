/**
 * A square or pedestrian area can be crossed anywhere. Every pair of places
 * where a way enters it gets a straight line, as long as the line stays inside
 * the area and out of its holes. Most of those lines are redundant and are
 * thinned out later.
 */
import { crossAt, inside, lengthMetres, toSegment } from "./geo.ts";
import type { Graph } from "./graph.ts";
import type { Prepared } from "./prepare.ts";

const MAX_ENTRIES = 150;
const MAX_LINE = 400;

type Ring = { ids: number[]; x: number[]; y: number[] };

function clear(
  rings: Ring[],
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  near: number,
): boolean {
  for (const r of rings)
    for (let i = 0; i + 1 < r.x.length; i++) {
      const t = crossAt(x0, y0, x1, y1, r.x[i]!, r.y[i]!, r.x[i + 1]!, r.y[i + 1]!);
      if (
        t === null ||
        t * Math.hypot(x1 - x0, y1 - y0) < near ||
        (1 - t) * Math.hypot(x1 - x0, y1 - y0) < near
      )
        continue;
      return false;
    }
  for (const f of [0.25, 0.5, 0.75]) {
    const px = x0 + f * (x1 - x0);
    const py = y0 + f * (y1 - y0);
    if (inside(rings, px, py)) continue;
    let onEdge = false;
    for (const r of rings)
      for (let i = 0; i + 1 < r.x.length && !onEdge; i++)
        onEdge = toSegment(px, py, r.x[i]!, r.y[i]!, r.x[i + 1]!, r.y[i + 1]!).d < near;
    if (!onEdge) return false;
  }
  return true;
}

/** Adds the lines to the graph and returns how many. */
export function addSquareLines(g: Graph, p: Prepared, mpu: number): number {
  const near = 0.4 / mpu;
  let added = 0;
  const degree = new Uint32Array(g.vx.length);
  for (const e of g.edges) {
    degree[e.a]!++;
    degree[e.b]!++;
  }
  for (const sq of p.squares) {
    const entries: number[] = [];
    const seen = new Set<number>();
    for (const r of sq.rings)
      for (const n of r.ids) {
        const v = p.vertexOf.get(n);
        if (v !== undefined && degree[v]! > 0 && !seen.has(v)) {
          seen.add(v);
          entries.push(v);
        }
      }
    if (entries.length < 2) continue;
    const use = entries.slice(0, MAX_ENTRIES);
    for (let i = 0; i < use.length; i++)
      for (let j = i + 1; j < use.length; j++) {
        const a = use[i]!;
        const b = use[j]!;
        const x = [g.vx[a]!, g.vx[b]!];
        const y = [g.vy[a]!, g.vy[b]!];
        const metres = lengthMetres(x, y);
        if (
          metres < 1 ||
          metres > MAX_LINE ||
          !clear(sq.rings, x[0]!, y[0]!, x[1]!, y[1]!, near)
        )
          continue;
        g.edges.push({
          a,
          b,
          x,
          y,
          kind: "square",
          role: "square",
          layer: 0,
          name: "",
          metres,
          live: true,
        });
        added++;
      }
  }
  return added;
}
