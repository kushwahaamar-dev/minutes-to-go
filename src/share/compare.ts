import type { State } from "../core/types.ts";
import { fitSize } from "../front/index.ts";
import type { FrontToilet } from "../front/index.ts";
import { TYPE, paletteAt } from "../look/index.ts";
import { capital, type Format, type Words } from "../words/index.ts";
import { drawMark } from "./mark.ts";
import { paintFront } from "./card.ts";
import type { Size } from "./props.ts";
import { fonts } from "./text.ts";

export interface CompareCity {
  name: string;
  toilets: readonly FrontToilet[];
  states: readonly State[];
  open: number;
}

/** The cities at one hour on one clock. */
export interface Compare {
  day: string;
  time: string;
  dark: number;
  cities: readonly CompareCity[];
}

interface Cell {
  x: number;
  y: number;
  width: number;
  height: number;
}

const GAP = 24;
/** Room for a city's name, whatever its list is like. */
const LEAST = 110;

/**
 * Cities in shelves, as many to a shelf as give the biggest windows. On a shelf each city is
 * as wide as its list is long, so that every window has the same size in every city.
 */
function shelves(counts: number[], box: Size, label: number) {
  let best = { css: 0, cells: [] as Cell[] };
  for (let perShelf = 1; perShelf <= counts.length; perShelf++) {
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
        css = Math.min(css, fitSize(n, width, height - label - 20, 1));
        x += width + GAP;
      }
    }
    if (css > best.css) best = { css, cells };
  }
  return best;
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
  const head = wide ? 128 : 290;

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

  const area = { width: width - pad * 2, height: height - head - pad };
  const label = wide ? 54 : 62;
  const { css, cells } = shelves(
    c.cities.map((city) => city.toilets.length),
    area,
    label,
  );
  c.cities.forEach((city, i) => {
    const cell = cells[i]!;
    const x = pad + cell.x;
    const y = head + cell.y;
    g.fillStyle = p.ink;
    g.font = fonts.text(
      TYPE.text.strong,
      fitFont(
        g,
        city.name,
        cell.width,
        wide ? 26 : 30,
        fonts.text.bind(null, TYPE.text.strong),
      ),
    );
    g.fillText(city.name, x, y + 22);
    g.fillStyle = p.mute;
    const figure = capital(w.dark.of(f, city.open, city.toilets.length));
    g.font = fonts.plain(
      TYPE.plain.plain,
      fitFont(
        g,
        figure,
        cell.width,
        wide ? 18 : 22,
        fonts.plain.bind(null, TYPE.plain.plain),
      ),
    );
    g.fillText(figure, x, y + label - 14);
    paintFront(
      g,
      city.toilets,
      city.states,
      p,
      { x, y: y + label, width: cell.width, height: cell.height - label - 20 },
      css,
    );
  });
  return out;
}
