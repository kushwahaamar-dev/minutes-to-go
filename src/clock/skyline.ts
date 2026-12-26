import type { Day } from "../core/types.ts";
import type { Sun } from "../light/index.ts";
import type { Palette } from "../look/index.ts";

export const COLUMNS = 48;
export const ROWS = 14;
/** The flag on the time line says the time. */
export interface Flag {
  text: string;
  font: string;
}

export interface Drawing {
  day: Day | null;
  sun: Sun;
  minute: number;
  cornerDay: Uint8Array | null;
  palette: Palette;
  flag: Flag;
  /** Height in device pixels of the strip for the corner's day. */
  strip: number;
}

/**
 * The day of the city as a row of buildings: one column for each half hour, a stack of
 * windows for the toilets listed as open and empty frames above them for the ones nobody
 * says anything about. Everything is on whole device pixels so that the windows stay sharp.
 */
export function drawSkyline(canvas: HTMLCanvasElement, d: Drawing) {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const g = canvas.getContext("2d")!;
  const p = d.palette;
  const strip = d.cornerDay ? d.strip : 0;
  const base = h - strip - (strip ? Math.round(3 * dpr) : 0);

  g.fillStyle = p.skyDark;
  g.fillRect(0, 0, w, base);
  const x0 = Math.round((d.sun.rise / 1440) * w);
  const x1 = Math.round((d.sun.set / 1440) * w);
  g.fillStyle = p.skyLight;
  g.fillRect(x0, 0, Math.max(0, x1 - x0), base);

  if (d.day) {
    const top = Math.max(1, ...d.day.open) * 1.08;
    const gap = Math.max(1, Math.round(dpr * 0.9));
    const rowH = base / ROWS;
    for (let i = 0; i < COLUMNS; i++) {
      const left = Math.round((i * w) / COLUMNS);
      const right = Math.round(((i + 1) * w) / COLUMNS) - gap;
      const open = d.day.open[i * 2]!;
      const unsure = d.day.unsure[i * 2]!;
      const lit = Math.round((open / top) * ROWS);
      const some = open > 0 && lit === 0;
      for (let r = 0; r < Math.max(lit, some ? 1 : 0); r++) {
        const yBottom = Math.round(base - r * rowH);
        const yTop = Math.round(base - (r + 1) * rowH) + gap;
        g.fillStyle = p.lit;
        if (some)
          g.fillRect(
            left,
            yBottom - Math.round(rowH * 0.45),
            right - left,
            Math.round(rowH * 0.45) - 1,
          );
        else g.fillRect(left, yTop, right - left, yBottom - yTop - 0);
      }
      const frames = Math.min(ROWS - lit, Math.round((unsure / top) * ROWS));
      g.strokeStyle = p.unsure;
      g.lineWidth = 1;
      for (let r = lit; r < lit + frames; r++) {
        const yBottom = Math.round(base - r * rowH);
        const yTop = Math.round(base - (r + 1) * rowH) + gap;
        g.strokeRect(left + 0.5, yTop + 0.5, right - left - 1, yBottom - yTop - 1);
      }
    }
  }
  g.fillStyle = p.ink;
  g.fillRect(0, base, w, Math.max(1, Math.round(dpr)));

  if (d.cornerDay) {
    const top = h - strip;
    for (let q = 0; q < 96; q++) {
      const v = d.cornerDay[q]!;
      if (!v) continue;
      const a = Math.round((q * w) / 96);
      const b = Math.round(((q + 1) * w) / 96);
      g.fillStyle = p.ink;
      if (v === 2) g.fillRect(a, top, b - a, strip);
      else
        g.fillRect(a, top + Math.round(strip / 2), b - a, Math.max(1, Math.round(dpr)));
    }
  }

  const line = Math.max(2, Math.round(2 * dpr));
  const x = Math.min(w - line, Math.max(0, Math.round((d.minute / 1440) * w) - line / 2));
  g.fillStyle = p.accent;
  g.fillRect(x, 0, line, base + Math.round(2 * dpr));
  g.font = d.flag.font;
  g.textBaseline = "middle";
  const pad = Math.round(4 * dpr);
  const flagW = Math.ceil(g.measureText(d.flag.text).width) + pad * 2;
  const flagH = Math.round(16 * dpr);
  const flagX = x + flagW + line > w ? x + line - flagW : x;
  g.fillStyle = p.accent;
  g.fillRect(flagX, 0, flagW, flagH);
  g.fillStyle = p.onAccent;
  g.fillText(d.flag.text, flagX + pad, flagH / 2 + dpr * 0.5);
}
