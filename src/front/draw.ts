import type { State } from "../core/types.ts";
import type { Palette } from "../look/index.ts";

/** The biggest windows (height in CSS pixels) that fit all of them in the box, as columns, rows and size. */
export function fitWindows(count: number, width: number, height: number) {
  for (let h = 16; h >= 2; h--) {
    const gap = Math.max(1, Math.round(h * 0.2));
    const w = Math.max(2, Math.round(h * 0.72));
    const cols = Math.max(1, Math.floor((width + gap) / (w + gap)));
    const rows = Math.ceil(count / cols);
    if (rows * (h + gap) - gap <= height) return { cols, rows, w, h, gap };
  }
  const cols = Math.max(1, Math.floor(width / 3));
  return { cols, rows: Math.ceil(count / cols), w: 2, h: 2, gap: 1 };
}

/** A house front with one window for every toilet: lit when listed as open, an empty frame when hours are not known, dark otherwise. */
export function drawFront(
  canvas: HTMLCanvasElement,
  states: readonly State[],
  palette: Palette,
) {
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth;
  const cssH = canvas.clientHeight;
  canvas.width = Math.max(1, Math.round(cssW * dpr));
  canvas.height = Math.max(1, Math.round(cssH * dpr));
  const g = canvas.getContext("2d")!;
  g.scale(dpr, dpr);
  const { cols, w, h, gap } = fitWindows(states.length, cssW, cssH);
  const left = Math.max(0, Math.floor((cssW - (cols * (w + gap) - gap)) / 2));
  g.strokeStyle = palette.unsure;
  g.lineWidth = 1;
  states.forEach((state, i) => {
    const x = left + (i % cols) * (w + gap);
    const y = Math.floor(i / cols) * (h + gap);
    if (state === "open") {
      g.fillStyle = palette.lit;
      g.fillRect(x, y, w, h);
    } else if (state === "unsure") {
      g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    } else {
      g.fillStyle = palette.skyDark;
      g.fillRect(x, y, w, h);
    }
  });
}
