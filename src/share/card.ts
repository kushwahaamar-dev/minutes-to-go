import type { State } from "../core/types.ts";
import {
  arrange,
  drawFront,
  fitSize,
  layoutOf,
  sizeOf,
  westToEast,
} from "../front/index.ts";
import type { FrontToilet, Size as WindowSize } from "../front/index.ts";
import { TYPE, paletteAt, type Palette } from "../look/index.ts";
import type { Words } from "../words/index.ts";
import { drawKey } from "./key.ts";
import { drawMark } from "./mark.ts";
import type { Size } from "./props.ts";
import { fonts, lines } from "./text.ts";

/** What the picture of one city says. Nothing in it says where anybody is. */
export interface Card {
  /** The map as it is now, drawn at this size. */
  map(width: number, height: number): HTMLCanvasElement;
  city: string;
  /** The short day and the hour, as the page says them. */
  day: string;
  time: string;
  /** The figures, already formatted. */
  open: string;
  listed: string;
  minutes: number;
  /** The share of the streets within the minutes of a toilet listed as open, as written: "54%", written for the sentence "From 54% of the streets you can reach one within 10 minutes.". */
  streets: string;
  /** 0 in day, 1 in night. */
  dark: number;
  toilets: readonly FrontToilet[];
  states: readonly State[];
}

/** The tallest window of a house front on the picture of one city, so that a small city does not get giant ones. */
const MOST = 28;

/** One house: the windows of a city in `cols` columns, its top left at x, y. */
export function paintHouse(
  g: CanvasRenderingContext2D,
  toilets: readonly FrontToilet[],
  states: readonly State[],
  palette: Palette,
  size: WindowSize,
  cols: number,
  x: number,
  y: number,
) {
  const layout = layoutOf(
    toilets.length,
    { width: cols * (size.w + size.gx) - size.gx },
    size,
  );
  const placed = arrange(toilets, westToEast(toilets), layout.rows);
  g.save();
  g.translate(x, y);
  drawFront(g, layout, placed, states, palette);
  g.restore();
}

/**
 * Draws a house front into a box of the picture, at the largest window size up to `most` that fits,
 * in the middle of the box from side to side. Returns the bottom of the house.
 */
export function paintFront(
  g: CanvasRenderingContext2D,
  toilets: readonly FrontToilet[],
  states: readonly State[],
  palette: Palette,
  box: { x: number; y: number; width: number; height: number },
  { most = MOST } = {},
): number {
  const css = Math.min(most, fitSize(toilets.length, box.width, box.height, 1));
  const size = sizeOf(css, 1);
  const layout = layoutOf(toilets.length, { width: box.width }, size);
  paintHouse(
    g,
    toilets,
    states,
    palette,
    size,
    layout.used,
    box.x + Math.floor((box.width - layout.width) / 2),
    box.y,
  );
  return box.y + layout.height;
}

function wordmark(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  px: number,
  w: Words,
  p: Palette,
) {
  drawMark(g, x, y - px * 0.8, px * 0.95, p);
  g.fillStyle = p.ink;
  g.font = fonts.text(TYPE.text.strong, px);
  g.textBaseline = "alphabetic";
  g.fillText(w.app.wordmark, x + px * 1.2, y);
}

/** The city, the day, the hour and the minutes, with the map and the house front. */
export function drawCard(c: Card, size: Size, w: Words): HTMLCanvasElement {
  const { width, height } = size;
  const p = paletteAt(c.dark);
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const g = out.getContext("2d")!;
  g.fillStyle = p.ground;
  g.fillRect(0, 0, width, height);
  const wide = width > height;
  const pad = wide ? 56 : 64;
  const rest = w.share.card.of(c.listed);
  const streets = [w.clock.shareFrom, c.streets, w.clock.shareRest(c.minutes)]
    .filter(Boolean)
    .join(" ");

  if (wide) {
    const mapX = 600;
    g.drawImage(c.map(width - mapX, height), mapX, 0);
    g.fillStyle = p.ink;
    g.fillRect(mapX - 2, 0, 2, height);
    const inner = mapX - pad * 2 + 8;
    wordmark(g, pad, pad - 6, 22, w, p);
    g.fillStyle = p.ink;
    g.font = fonts.text(TYPE.text.strong, 64);
    g.fillText(c.city, pad, 146);
    g.fillStyle = p.mute;
    g.font = fonts.plain(TYPE.plain.strong, 24);
    g.fillText(`${c.day}, ${c.time}`, pad, 184);
    g.fillStyle = p.ink;
    g.font = fonts.text(TYPE.text.strong, 124);
    g.fillText(c.open, pad - 4, 300);
    const after = g.measureText(c.open).width + 22;
    g.font = fonts.text(TYPE.text.plain, 25);
    lines(g, rest, pad + after - 4, 256, inner - after, 30);
    g.font = fonts.text(TYPE.text.plain, 25);
    lines(g, streets, pad, 346, inner + 16, 30);
    paintFront(g, c.toilets, c.states, p, {
      x: pad,
      y: 392,
      width: inner,
      height: 150,
    });
    drawKey(g, pad, 568, inner, w, p, 15);
    return out;
  }

  const mapTop = 548;
  const mapHeight = 492;
  g.drawImage(c.map(width, mapHeight), 0, mapTop);
  g.fillStyle = p.ink;
  g.fillRect(0, mapTop - 2, width, 2);
  g.fillRect(0, mapTop + mapHeight, width, 2);
  wordmark(g, pad, pad + 4, 28, w, p);
  g.font = fonts.text(TYPE.text.strong, 92);
  g.fillText(c.city, pad, 196);
  g.fillStyle = p.mute;
  g.font = fonts.plain(TYPE.plain.strong, 32);
  g.fillText(`${c.day}, ${c.time}`, pad, 250);
  g.fillStyle = p.ink;
  g.font = fonts.text(TYPE.text.strong, 170);
  g.fillText(c.open, pad - 6, 410);
  const after = g.measureText(c.open).width + 28;
  g.font = fonts.text(TYPE.text.plain, 34);
  lines(g, rest, pad + after, 340, width - pad * 2 - after, 42);
  g.font = fonts.text(TYPE.text.plain, 34);
  lines(g, streets, pad, 470, width - pad * 2, 42);
  paintFront(g, c.toilets, c.states, p, {
    x: pad,
    y: mapTop + mapHeight + 40,
    width: width - pad * 2,
    height: 150,
  });
  drawKey(g, pad, height - 82, width - pad * 2, w, p, 24);
  return out;
}
