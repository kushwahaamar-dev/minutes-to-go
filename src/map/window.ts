/** A rectangle in CSS pixels whose edges lie on card pixels. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Window {
  /** The whole mark, frame included. */
  outer: Rect;
  /** The glass: four panes for a window with a cross, one for a plain frame. */
  panes: Rect[];
}

/** A window is a little narrower than it is tall. */
const SHAPE = 0.8;

/** Frame and cross of a window listed as open, as shares of its height. */
const FRAME = 0.11;
const BAR = 0.08;
/** The frame alone, for hours not known. */
const THIN = 0.09;

const SMALLEST_PANE = 1;

/** The size that leaves `pane` card pixels of glass on each side of a cross of width `bar`, grown to the nearest that can. */
function fitted(target: number, edge: number, bar: number): number {
  const inner = Math.max(2 * SMALLEST_PANE + bar, target - 2 * edge);
  return 2 * edge + inner + ((inner - bar) % 2);
}

/**
 * The mark of a toilet listed as open (a frame with a cross, four panes) or of one whose hours are
 * not known (the frame alone), on a screen with `ratio` card pixels to a CSS pixel. Every edge is on
 * a card pixel and the cross stands in the middle, so the window is the same window at every size and
 * on every screen: it never loses a bar or turns into two slits. `size` is its height in CSS pixels.
 */
export function windowAt(
  cx: number,
  cy: number,
  size: number,
  ratio: number,
  cross: boolean,
): Window {
  const tall = Math.max(1, Math.round(size * ratio));
  const edge = Math.max(1, Math.round(tall * (cross ? FRAME : THIN)));
  const bar = cross ? Math.max(1, Math.round(tall * BAR)) : 0;
  const h = fitted(tall, edge, bar);
  const w = fitted(Math.round(tall * SHAPE), edge, bar);
  const left = Math.round(cx * ratio - w / 2);
  const top = Math.round(cy * ratio - h / 2);
  const rect = (x: number, y: number, rw: number, rh: number): Rect => ({
    x: x / ratio,
    y: y / ratio,
    w: rw / ratio,
    h: rh / ratio,
  });
  const panes: Rect[] = [];
  if (cross) {
    const pw = (w - 2 * edge - bar) / 2;
    const ph = (h - 2 * edge - bar) / 2;
    for (const col of [0, 1])
      for (const row of [0, 1])
        panes.push(
          rect(left + edge + col * (pw + bar), top + edge + row * (ph + bar), pw, ph),
        );
  } else panes.push(rect(left + edge, top + edge, w - 2 * edge, h - 2 * edge));
  return { outer: rect(left, top, w, h), panes };
}

/** A toilet listed as shut or out: a solid block of the same size as a plain frame. */
export function blockAt(cx: number, cy: number, size: number, ratio: number): Rect {
  return windowAt(cx, cy, size, ratio, false).outer;
}
