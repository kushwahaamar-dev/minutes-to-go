import { HEIGHTS, layoutOf, sizeOf, type Size } from "./layout.ts";

/** One house of the street: where its block of windows stands, in whole device pixels. */
export interface House {
  /** The place of the city in the order the street was asked for. */
  index: number;
  /** Where the slot of the house begins: wide enough for the house and for its label. */
  x: number;
  slot: number;
  /** The block of windows, with its own width and height. */
  top: number;
  width: number;
  height: number;
  cols: number;
  line: number;
}

export interface Line {
  /** Top of the tallest house, and the ground line under all of them. */
  top: number;
  ground: number;
}

export interface Street {
  size: Size;
  houses: House[];
  lines: Line[];
  /** The whole street with the labels, in device pixels. */
  height: number;
}

export interface StreetBox {
  /** Device pixels. */
  width: number;
  /** Gap between slots on a line. */
  gap: number;
  /** Room under a ground line for the name and the figure. */
  label: number;
  /** Air between a label and the next ground line's tallest house. */
  between: number;
}

/** How much wider than high a block of windows is made. */
const WIDER = 1.3;

/**
 * Every window of every city has the size `size`; a house is as many of them as its city has
 * toilets on the list, in as many columns as make a block a little wider than high. Houses stand
 * in the order given on lines, left to right, and every line has one ground line that all its
 * houses stand on. `least[i]` is the width the label of house i needs.
 */
export function streetOf(
  counts: readonly number[],
  least: readonly number[],
  box: StreetBox,
  size: Size,
): Street {
  const pw = size.w + size.gx;
  const ph = size.h + size.gy;
  const most = Math.max(1, Math.floor((box.width + size.gx) / pw));
  const blocks = counts.map((n, index) => {
    const wanted = Math.round(Math.sqrt((Math.max(1, n) * ph * WIDER) / pw));
    const cols = Math.min(most, Math.max(1, wanted));
    const layout = layoutOf(n, { width: cols * pw - size.gx }, size);
    return { index, cols: layout.used, width: layout.width, height: layout.height };
  });

  const houses: House[] = [];
  const lines: Line[] = [];
  let y = 0;
  for (let i = 0; i < blocks.length; ) {
    let x = 0;
    const row: typeof blocks = [];
    while (i < blocks.length) {
      const b = blocks[i]!;
      const slot = Math.max(b.width, Math.min(least[i] ?? 0, box.width));
      if (row.length && x + slot > box.width) break;
      row.push(b);
      houses.push({
        index: b.index,
        x,
        slot,
        top: 0,
        width: b.width,
        height: b.height,
        cols: b.cols,
        line: lines.length,
      });
      x += slot + box.gap;
      i++;
    }
    const tall = Math.max(...row.map((b) => b.height));
    for (const h of houses) if (h.line === lines.length) h.top = y + tall - h.height;
    lines.push({ top: y, ground: y + tall });
    y += tall + box.label + box.between;
  }
  return { size, houses, lines, height: Math.max(0, y - box.between) };
}

/**
 * The largest window at which the first `visible` houses fit in `room` device pixels of height.
 * Steps are the window heights of `HEIGHTS` (CSS pixels), at this pixel ratio, no larger than `cap`,
 * and the houses stand on no more than `lines` ground lines.
 */
export function fitStreet(
  counts: readonly number[],
  least: readonly number[],
  box: StreetBox,
  dpr: number,
  room: number,
  visible: number,
  { cap = 28, lines = Infinity } = {},
): Street {
  const first = counts.slice(0, visible);
  let best = streetOf(counts, least, box, sizeOf(HEIGHTS[0]!, dpr));
  for (const css of HEIGHTS) {
    if (css > cap) break;
    const size = sizeOf(css, dpr);
    const street = streetOf(first, least, box, size);
    if (street.height > room || street.lines.length > lines) break;
    best = streetOf(counts, least, box, size);
  }
  return best;
}
