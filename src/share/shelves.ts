import { fitSize, layoutOf, sizeOf } from "../front/index.ts";
import type { Size } from "./props.ts";

export interface Cell {
  x: number;
  y: number;
  width: number;
  height: number;
}

const GAP = 24;
/** Room for a city's name, whatever its list is like. */
const LEAST = 110;

/** The step that fits, or how far past the box the smallest one goes, below zero. */
function score(count: number, width: number, height: number): number {
  if (height <= 0) return -1e9;
  const css = fitSize(count, width, height, 1);
  const need = layoutOf(count, { width }, sizeOf(css, 1)).height;
  return need <= height ? css : -need / height;
}

/**
 * Cities in shelves, as many to a shelf as give the biggest windows. On a shelf each city is
 * as wide as its list is long, so that every window has the same size in every city.
 */
export function shelves(counts: number[], box: Size, label: number) {
  let best = { css: -Infinity, cells: [] as Cell[] };
  for (let perShelf = 1; perShelf <= counts.length; perShelf++) {
    if (LEAST * perShelf + GAP * (perShelf - 1) > box.width) break;
    const shelfCount = Math.ceil(counts.length / perShelf);
    const height = box.height / shelfCount;
    const cells: Cell[] = [];
    let css = Infinity;
    for (let from = 0; from < counts.length; from += perShelf) {
      const row = counts.slice(from, from + perShelf);
      const room = Math.max(0, box.width - GAP * (row.length - 1) - LEAST * row.length);
      const total = row.reduce((a, b) => a + b, 0);
      let x = 0;
      for (const n of row) {
        const width = LEAST + (room * n) / total;
        cells.push({ x, y: (from / perShelf) * height, width, height });
        css = Math.min(css, score(n, width, height - label - 10));
        x += width + GAP;
      }
    }
    if (css > best.css) best = { css, cells };
  }
  return best;
}
