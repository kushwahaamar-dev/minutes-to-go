import type { Palette } from "../look/index.ts";

/** The mark: a window with four panes, 12 units wide and 14 high, frame and bars 2. */
export function drawMark(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  p: Palette,
) {
  const u = height / 14;
  g.fillStyle = p.ink;
  g.fillRect(x, y, 12 * u, 14 * u);
  g.fillStyle = p.window;
  for (const col of [2, 7])
    for (const row of [2, 8]) g.fillRect(x + col * u, y + row * u, 3 * u, 4 * u);
}
