import type { State } from "../core/types.ts";
import { shutTone } from "../front/draw.ts";
import { TYPE, type Palette } from "../look/index.ts";
import type { Words } from "../words/index.ts";
import { fonts } from "./text.ts";

/** A window of the key: the same three looks as on the houses, at a size that can be read. */
function glyph(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  kind: State,
  p: Palette,
) {
  const [w, h] = [12 * scale, 16 * scale];
  if (kind === "open") {
    g.fillStyle = p.ink;
    g.fillRect(x, y, w, h);
    g.fillStyle = p.window;
    for (const [dx, dy] of [
      [2, 2],
      [7, 2],
      [2, 9],
      [7, 9],
    ] as const)
      g.fillRect(x + dx * scale, y + dy * scale, 3 * scale, 5 * scale);
  } else if (kind === "unsure") {
    g.strokeStyle = p.unsure;
    g.lineWidth = Math.max(1, scale);
    g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  } else {
    g.fillStyle = shutTone(p);
    g.fillRect(x, y, w, h);
  }
}

/**
 * The line that says what a window is and what each look means, as the page says it. If it is
 * too wide for `width` the three looks go on a second line. Returns the baseline of the last line.
 */
export function drawKey(
  g: CanvasRenderingContext2D,
  x: number,
  baseline: number,
  width: number,
  w: Words,
  p: Palette,
  px: number,
): number {
  const scale = px / 17;
  g.font = fonts.plain(TYPE.plain.plain, px);
  g.textBaseline = "alphabetic";
  const gap = 28 * scale;
  const kinds = ["open", "unsure", "shut"] as const;
  const item = (kind: (typeof kinds)[number]) =>
    20 * scale + g.measureText(w.dark.key[kind]).width + gap;
  const lead = g.measureText(w.dark.key.lead).width + gap;
  const items = kinds.reduce((sum, k) => sum + item(k), 0);
  const one = lead + items - gap <= width;
  let at = x;
  let line = baseline;
  g.fillStyle = p.mute;
  g.fillText(w.dark.key.lead, x, line);
  if (one) at = x + lead;
  else line += px * 1.5;
  for (const kind of kinds) {
    glyph(g, at, line - 14 * scale, scale, kind, p);
    g.fillStyle = p.mute;
    g.fillText(w.dark.key[kind], at + 20 * scale, line);
    at += item(kind);
  }
  return line;
}
