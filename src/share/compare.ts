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

/** How many columns of cities give the biggest windows. Fewer columns win a tie. */
function columns(count: number, most: number, box: Size, label: number) {
  let best = { cols: 1, css: 0 };
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const css = fitSize(most, box.width / cols - 24, box.height / rows - label - 20, 1);
    if (css > best.css) best = { cols, css };
  }
  return best;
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
  const most = Math.max(...c.cities.map((city) => city.toilets.length));
  const label = wide ? 54 : 62;
  const { cols, css } = columns(c.cities.length, most, area, label);
  const rows = Math.ceil(c.cities.length / cols);
  const cellW = area.width / cols;
  const cellH = area.height / rows;
  c.cities.forEach((city, i) => {
    const x = pad + (i % cols) * cellW;
    const y = head + Math.floor(i / cols) * cellH;
    g.fillStyle = p.ink;
    g.font = fonts.text(TYPE.text.strong, Math.min(30, Math.max(15, cellW / 7)));
    g.fillText(city.name, x, y + 22);
    g.fillStyle = p.mute;
    g.font = fonts.plain(TYPE.plain.plain, Math.min(22, Math.max(12, cellW / 11)));
    g.fillText(capital(w.dark.of(f, city.open, city.toilets.length)), x, y + label - 12);
    paintFront(
      g,
      city.toilets,
      city.states,
      p,
      { x, y: y + label, width: cellW - 24, height: cellH - label - 20 },
      css,
    );
  });
  return out;
}
