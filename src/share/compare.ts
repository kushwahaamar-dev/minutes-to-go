import type { State } from "../core/types.ts";
import type { FrontToilet } from "../front/index.ts";
import { TYPE, paletteAt } from "../look/index.ts";
import { capital, type Format, type Words } from "../words/index.ts";
import { drawMark } from "./mark.ts";
import { paintFront } from "./card.ts";
import type { Size } from "./props.ts";
import { shelves } from "./shelves.ts";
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
  // with many cities the name and the figure share one line
  const compact = c.cities.length > 12;
  const label = compact ? 36 : wide ? 54 : 62;
  const { css, cells } = shelves(
    c.cities.map((city) => city.toilets.length),
    area,
    label,
  );
  const nameFont = fonts.text.bind(null, TYPE.text.strong);
  const figureFont = fonts.plain.bind(null, TYPE.plain.plain);
  c.cities.forEach((city, i) => {
    const cell = cells[i]!;
    const x = pad + cell.x;
    const y = head + cell.y;
    const figure = capital(w.dark.of(f, city.open, city.toilets.length));
    g.fillStyle = p.ink;
    const nameWidth = compact ? cell.width * 0.55 : cell.width;
    g.font = nameFont(
      fitFont(g, city.name, nameWidth, compact ? 18 : wide ? 26 : 30, nameFont),
    );
    g.fillText(city.name, x, y + 22);
    g.fillStyle = p.mute;
    g.font = figureFont(
      fitFont(
        g,
        figure,
        compact ? cell.width * 0.4 : cell.width,
        compact ? 13 : wide ? 18 : 22,
        figureFont,
      ),
    );
    g.textAlign = compact ? "right" : "left";
    g.fillText(figure, compact ? x + cell.width : x, y + (compact ? 22 : label - 14));
    g.textAlign = "left";
    paintFront(
      g,
      city.toilets,
      city.states,
      p,
      { x, y: y + label, width: cell.width, height: cell.height - label - 10 },
      css,
    );
  });
  return out;
}
