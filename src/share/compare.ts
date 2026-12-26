import type { State } from "../core/types.ts";
import { fitStreet, type FrontToilet } from "../front/index.ts";
import { TYPE, paletteAt } from "../look/index.ts";
import { type Format, type Words } from "../words/index.ts";
import { drawMark } from "./mark.ts";
import { paintHouse } from "./card.ts";
import { drawKey } from "./key.ts";
import type { Size } from "./props.ts";
import { fonts } from "./text.ts";

export interface CompareCity {
  name: string;
  toilets: readonly FrontToilet[];
  states: readonly State[];
  open: number;
}

/** The cities at one hour on one clock. Whoever calls it chooses which cities, at most six. */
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

/** The comparison: one street of houses, every window the same size, standing on common ground lines. */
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
  const foot = wide ? 76 : 110;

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

  const namePx = wide ? 24 : 30;
  const figurePx = wide ? 18 : 24;
  const room = { width: width - pad * 2, height: height - head - foot };
  const labels = c.cities.map((city) => {
    g.font = fonts.text(TYPE.text.strong, namePx);
    const name = g.measureText(city.name).width;
    g.font = fonts.plain(TYPE.plain.plain, figurePx);
    const figure = g.measureText(
      w.dark.of(f, city.toilets.length, city.toilets.length),
    ).width;
    return Math.ceil(Math.max(name, figure));
  });
  const street = fitStreet(
    c.cities.map((city) => city.toilets.length),
    labels,
    {
      width: room.width,
      gap: wide ? 28 : 32,
      label: figurePx + namePx + (wide ? 14 : 20),
      between: wide ? 20 : 36,
    },
    1,
    room.height,
    c.cities.length,
    { lines: wide ? 1 : 2 },
  );
  const lower = head + Math.max(0, Math.floor((room.height - street.height) / 2));

  street.lines.forEach((line, n) => {
    const row = street.houses.filter((h) => h.line === n);
    const end = row[row.length - 1]!;
    const shift = pad + Math.floor((room.width - (end.x + end.slot)) / 2);
    g.fillStyle = p.ink;
    g.fillRect(pad, lower + line.ground, room.width, 2);
    for (const h of row) {
      const city = c.cities[h.index]!;
      const x = shift + h.x;
      paintHouse(g, city.toilets, city.states, p, street.size, h.cols, x, lower + h.top);
      g.fillStyle = p.ink;
      g.textAlign = "left";
      g.font = fonts.text(
        TYPE.text.strong,
        fitFont(g, city.name, h.slot, namePx, (px) => fonts.text(TYPE.text.strong, px)),
      );
      g.fillText(city.name, x, lower + line.ground + 8 + namePx);
      g.fillStyle = p.mute;
      const figure = w.dark.of(f, city.open, city.toilets.length);
      g.font = fonts.plain(
        TYPE.plain.plain,
        fitFont(g, figure, h.slot, figurePx, (px) => fonts.plain(TYPE.plain.plain, px)),
      );
      g.fillText(figure, x, lower + line.ground + 12 + namePx + figurePx);
    }
  });
  drawKey(g, pad, height - foot + (wide ? 34 : 56), room.width, w, p, wide ? 17 : 24);
  return out;
}
