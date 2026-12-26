import type { State } from "../core/types.ts";
import { HEIGHTS, type FrontToilet } from "../front/index.ts";
import { TYPE, paletteAt, type Palette } from "../look/index.ts";
import { type Format, type Words } from "../words/index.ts";
import { drawMark } from "./mark.ts";
import { paintFront } from "./card.ts";
import type { Size } from "./props.ts";
import { tiles } from "./tiles.ts";
import { fonts } from "./text.ts";

export interface CompareCity {
  name: string;
  toilets: readonly FrontToilet[];
  states: readonly State[];
  open: number;
}

/** The cities at one hour on one clock. Whoever calls it chooses which cities, at most eight. */
export interface Compare {
  day: string;
  time: string;
  dark: number;
  cities: readonly CompareCity[];
}

/** The largest size up to `most` at which the text is no wider than `width`. */
function fitFont(
  g: CanvasRenderingContext2D,
  text: string,
  width: number,
  most: number,
  font: (px: number) => string,
): number {
  for (let px = most; px > 10; px--) {
    g.font = font(px);
    if (g.measureText(text).width <= width) return px;
  }
  return 10;
}

/** A window of the key: the same three looks as on the fronts, at a size that can be read. */
function glyph(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: State,
  p: Palette,
) {
  if (kind === "open") {
    g.fillStyle = p.ink;
    g.fillRect(x, y, 12, 16);
    g.fillStyle = p.window;
    for (const [dx, dy] of [
      [2, 2],
      [7, 2],
      [2, 9],
      [7, 9],
    ] as const)
      g.fillRect(x + dx, y + dy, 3, 5);
  } else if (kind === "unsure") {
    g.strokeStyle = p.unsure;
    g.lineWidth = 1;
    g.strokeRect(x + 0.5, y + 0.5, 11, 15);
  } else {
    g.fillStyle = p.ink;
    g.fillRect(x, y, 12, 16);
  }
}

/** The key under the tiles: one line that says what a window is and what each look means. */
function key(
  g: CanvasRenderingContext2D,
  x: number,
  baseline: number,
  w: Words,
  p: Palette,
  px: number,
) {
  g.font = fonts.plain(TYPE.plain.plain, px);
  g.fillStyle = p.mute;
  g.fillText(w.dark.key.lead, x, baseline);
  let at = x + g.measureText(w.dark.key.lead).width + 28;
  for (const kind of ["open", "unsure", "shut"] as const) {
    glyph(g, at, baseline - 14, kind, p);
    g.fillStyle = p.mute;
    const label = w.dark.key[kind];
    g.fillText(label, at + 20, baseline);
    at += 20 + g.measureText(label).width + 28;
  }
}

export function drawCompare(
  c: Compare,
  size: Size,
  w: Words,
  f: Format,
): HTMLCanvasElement {
  const { width, height } = size;
  const p = paletteAt(c.dark);
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const g = out.getContext("2d")!;
  g.fillStyle = p.ground;
  g.fillRect(0, 0, width, height);
  const wide = width > height;
  const pad = wide ? 48 : 64;
  const head = wide ? 150 : 322;
  const foot = wide ? 44 : 56;

  drawMark(g, pad, wide ? 24 : 52, wide ? 20 : 26, p);
  g.fillStyle = p.ink;
  g.textBaseline = "alphabetic";
  g.font = fonts.text(TYPE.text.strong, wide ? 22 : 28);
  g.fillText(w.app.wordmark, pad + (wide ? 30 : 38), wide ? 42 : 76);
  g.font = fonts.text(TYPE.text.strong, wide ? 56 : 92);
  g.fillText(w.dark.title, pad, wide ? 104 : 196);
  g.fillStyle = p.mute;
  g.font = fonts.plain(TYPE.plain.strong, wide ? 24 : 32);
  g.textAlign = wide ? "right" : "left";
  g.fillText(`${c.day}, ${c.time}`, wide ? width - pad : pad, wide ? 104 : 248);
  g.textAlign = "left";
  g.font = fonts.plain(TYPE.plain.plain, wide ? 18 : 24);
  g.fillText(w.dark.listsShort, pad, head - (wide ? 22 : 30));

  const area = { width: width - pad * 2, height: height - head - pad - foot };
  const label = wide ? 54 : 62;
  const cells = tiles(c.cities.length, area, wide);
  c.cities.forEach((city, i) => {
    const cell = cells[i]!;
    const x = pad + cell.x;
    const y = head + cell.y;
    const figure = w.dark.of(f, city.open, city.toilets.length);
    g.fillStyle = p.ink;
    const name = fonts.text.bind(null, TYPE.text.strong);
    g.font = name(fitFont(g, city.name, cell.width, wide ? 26 : 30, name));
    g.fillText(city.name, x, y + 22);
    g.fillStyle = p.mute;
    const number = fonts.plain.bind(null, TYPE.plain.plain);
    g.font = number(fitFont(g, figure, cell.width, wide ? 18 : 22, number));
    g.fillText(figure, x, y + label - 14);
    paintFront(
      g,
      city.toilets,
      city.states,
      p,
      { x, y: y + label, width: cell.width, height: cell.height - label },
      { most: HEIGHTS[HEIGHTS.length - 1], centred: true },
    );
  });
  key(g, pad, height - pad + (wide ? 8 : 0), w, p, wide ? 17 : 24);
  return out;
}
