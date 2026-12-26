/** Where each window of a house front stands, in whole device pixels. */

/** Window heights in CSS pixels, the steps a front can be drawn at. */
export const HEIGHTS = [
  3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 24, 28, 34, 40, 48, 56, 64,
];

/** Below this many device pixels a window has no frame: it is a solid cell. */
export const SOLID_BELOW = 6;

export interface Size {
  w: number;
  h: number;
  /** Frame thickness, and the cross bars when there is room for them. */
  line: number;
  bars: boolean;
  /** Under `SOLID_BELOW` device pixels: a square cell with no frame and no gap. */
  solid: boolean;
  gx: number;
  gy: number;
}

/** A window 5 wide and 7 high, with panes of whole pixels on both sides of the bars. */
export function sizeOf(cssHeight: number, dpr: number): Size {
  const h0 = Math.max(3, Math.round(cssHeight * dpr));
  if (h0 < SOLID_BELOW)
    return { w: h0, h: h0, line: 1, bars: false, solid: true, gx: 0, gy: 0 };
  const line = Math.max(1, Math.round(h0 / 14));
  const bars = h0 >= 11;
  if (!bars) {
    const w = Math.max(2, Math.round(h0 * 0.7));
    return {
      w,
      h: h0,
      line,
      bars,
      solid: false,
      gx: Math.max(1, Math.round(w * 0.5)),
      gy: 1,
    };
  }
  const paneW = Math.max(1, Math.round((h0 * 0.714 - 3 * line) / 2));
  const paneH = Math.max(1, Math.round((h0 - 3 * line) / 2));
  const w = 3 * line + 2 * paneW;
  const h = 3 * line + 2 * paneH;
  return {
    w,
    h,
    line,
    bars,
    solid: false,
    gx: Math.max(1, Math.round(w * 0.4)),
    gy: Math.max(1, Math.round(h * 0.35)),
  };
}

export interface Layout {
  size: Size;
  cols: number;
  rows: number;
  /** Columns that hold a window: the last may be shorter. */
  used: number;
  top: number;
  /** The space the windows take up. */
  width: number;
  height: number;
}

/** Windows run down a column, then on to the next. `box` is the canvas in device pixels. */
export function layoutOf(
  count: number,
  box: { width: number; height?: number },
  size: Size,
): Layout {
  const cols = Math.max(1, Math.floor((box.width + size.gx) / (size.w + size.gx)));
  const rows = Math.max(1, Math.ceil(count / cols));
  const used = Math.max(1, Math.ceil(count / rows));
  const width = used * (size.w + size.gx) - size.gx;
  const height = rows * (size.h + size.gy) - size.gy;
  return {
    size,
    cols,
    rows,
    used,
    top: Math.max(0, Math.floor(((box.height ?? height) - height) / 2)),
    width,
    height,
  };
}

/** The largest step at which all windows fit in the box (CSS pixels, scaled by dpr). */
export function fitSize(
  count: number,
  cssWidth: number,
  cssHeight: number,
  dpr: number,
): number {
  let best: number = HEIGHTS[0]!;
  for (const css of HEIGHTS) {
    const layout = layoutOf(
      count,
      { width: Math.round(cssWidth * dpr) },
      sizeOf(css, dpr),
    );
    if (layout.height > cssHeight * dpr) break;
    best = css;
  }
  return best;
}

/** Where a window stands, from its place in the arrangement. */
export const cellOf = (layout: Layout, slot: number) => {
  const col = Math.floor(slot / layout.rows);
  const row = slot % layout.rows;
  return {
    x: col * (layout.size.w + layout.size.gx),
    y: layout.top + row * (layout.size.h + layout.size.gy),
  };
};

/** The place whose window (and the gap after it) holds the point, or -1. */
export function slotAt(layout: Layout, count: number, x: number, y: number): number {
  const { size } = layout;
  const col = Math.floor(x / (size.w + size.gx));
  const row = Math.floor((y - layout.top) / (size.h + size.gy));
  if (col < 0 || row < 0 || col >= layout.used || row >= layout.rows) return -1;
  const slot = col * layout.rows + row;
  return slot < count ? slot : -1;
}
