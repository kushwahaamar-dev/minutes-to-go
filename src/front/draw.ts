import type { State } from "../core/types.ts";
import type { Palette } from "../look/index.ts";
import { cellOf, type Layout } from "./layout.ts";

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function drawWindow(
  g: Context,
  x: number,
  y: number,
  layout: Layout,
  state: State,
  p: Palette,
) {
  const { w, h, line, bars } = layout.size;
  if (state === "open") {
    g.fillStyle = p.ink;
    g.fillRect(x, y, w, h);
    g.fillStyle = p.window;
    if (!bars) {
      g.fillRect(x + 1, y + 1, Math.max(0, w - 2), Math.max(0, h - 2));
      return;
    }
    const paneW = (w - 3 * line) / 2;
    const paneH = (h - 3 * line) / 2;
    for (const col of [0, 1])
      for (const row of [0, 1])
        g.fillRect(
          x + line + col * (paneW + line),
          y + line + row * (paneH + line),
          paneW,
          paneH,
        );
  } else if (state === "unsure") {
    g.strokeStyle = p.unsure;
    g.lineWidth = 1;
    g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  } else {
    g.fillStyle = p.ink;
    g.fillRect(x, y, w, h);
  }
}

/**
 * A house front: one window for every toilet. White with its cross bars when the list gives
 * it as open, an empty frame when hours are not known, ink when listed as shut.
 * `placed[slot]` is the toilet that stands at that place.
 */
export function drawFront(
  g: Context,
  layout: Layout,
  placed: readonly number[],
  states: readonly State[],
  palette: Palette,
  focus = -1,
) {
  placed.forEach((toilet, slot) => {
    const { x, y } = cellOf(layout, slot);
    drawWindow(g, x, y, layout, states[toilet]!, palette);
  });
  if (focus >= 0 && focus < placed.length) {
    const { x, y } = cellOf(layout, focus);
    const { w, h } = layout.size;
    const edge = Math.max(2, layout.size.line);
    g.strokeStyle = palette.accent;
    g.lineWidth = edge;
    g.strokeRect(x - edge, y - edge, w + 2 * edge, h + 2 * edge);
  }
}
