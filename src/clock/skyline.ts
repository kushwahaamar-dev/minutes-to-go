import type { Day } from "../core/types.ts";
import { darkness, type Sun } from "../light/index.ts";
import { paletteAt, type Palette } from "../look/index.ts";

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
}

const QUARTERS = 96;
const SQUARE = { least: 3.4, best: 5, most: 8 };
const UNITS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 75, 80, 100];

/** Where the day lies on the canvas, in device pixels. */
export interface Grid {
  /** Columns for one quarter hour. */
  columns: number;
  /** From one square to the next. */
  pitch: number;
  gap: number;
  /** Midnight and midnight. */
  left: number;
  right: number;
}

/**
 * Every quarter hour gets the same whole number of columns and every column the same whole
 * number of pixels, so that the squares are squares at every width and the hours stand
 * exactly where they belong. What is left over lies before and after midnight.
 */
export function dayGrid(width: number, dpr: number): Grid {
  let best = {
    columns: 1,
    pitch: Math.max(1, Math.floor(width / QUARTERS)),
    cost: Infinity,
  };
  for (let columns = 1; columns <= 8; columns++) {
    const pitch = Math.floor(width / (QUARTERS * columns));
    if (pitch < 2) break;
    const size = pitch / dpr;
    const lost = 1 - (pitch * QUARTERS * columns) / width;
    const off =
      size < SQUARE.least || size > SQUARE.most ? 1 : Math.abs(size - SQUARE.best) / 20;
    const cost = lost + off;
    if (cost < best.cost) best = { columns, pitch, cost };
  }
  const day = best.pitch * QUARTERS * best.columns;
  const left = Math.max(0, Math.floor((width - day) / 2));
  return {
    columns: best.columns,
    pitch: best.pitch,
    gap: Math.max(1, Math.round(best.pitch / 6)),
    left,
    right: left + day,
  };
}

/** How many toilets one square stands for, so that the fullest quarter hour fits. */
export function unitFor(most: number, rows: number) {
  const need = most / Math.max(1, rows);
  return UNITS.find((u) => u >= need) ?? Math.ceil(need / 50) * 50;
}

export const xOf = (grid: Grid, minute: number) =>
  grid.left + (minute / 1440) * (grid.right - grid.left);

/**
 * The day of the city: squares of ink for the toilets listed as open in each quarter hour,
 * empty ones above them for those whose hours are not known, on the paper of that hour.
 */
export function drawSkyline(canvas: HTMLCanvasElement, d: Drawing): Grid {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const g = canvas.getContext("2d")!;
  const p = d.palette;
  const grid = dayGrid(w, dpr);
  const { pitch, gap, columns } = grid;
  const square = pitch - gap;
  const flagH = Math.round(17 * dpr);
  const strip = d.cornerDay ? Math.round(6 * dpr) : 0;
  const base = h - (strip ? strip + Math.round(3 * dpr) : 0);

  // the paper of each quarter hour, sunset and sunrise included
  for (let q = 0; q < QUARTERS; q++) {
    g.fillStyle = paletteAt(darkness(q * 15 + 7.5, d.sun)).ground;
    const from = q === 0 ? 0 : grid.left + q * pitch * columns;
    const to = q === QUARTERS - 1 ? w : grid.left + (q + 1) * pitch * columns;
    g.fillRect(from, 0, to - from, base);
  }

  if (d.day) {
    const { open, unsure } = d.day;
    let most = 1;
    for (let q = 0; q < QUARTERS; q++) most = Math.max(most, open[q]! + unsure[q]!);
    const unit = unitFor(most, Math.floor((base - flagH) / pitch));
    const line = Math.max(1, Math.floor(dpr / 1.5));
    for (let c = 0; c < QUARTERS * columns; c++) {
      const q = Math.floor(c / columns);
      const x = grid.left + c * pitch;
      const lit = open[q]! / unit;
      const whole = Math.floor(lit);
      g.fillStyle = p.lit;
      for (let r = 0; r < whole; r++)
        g.fillRect(x, base - (r + 1) * pitch + gap, square, square);
      const part = lit > whole ? Math.max(1, Math.round((lit - whole) * square)) : 0;
      if (part) g.fillRect(x, base - whole * pitch - part, square, part);
      g.strokeStyle = p.unsure;
      g.lineWidth = line;
      const top = Math.round(lit + unsure[q]! / unit);
      for (let r = Math.ceil(lit); r < top; r++)
        g.strokeRect(
          x + line / 2,
          base - (r + 1) * pitch + gap + line / 2,
          square - line,
          square - line,
        );
    }
  }

  g.fillStyle = p.ink;
  g.fillRect(0, base, w, Math.max(1, Math.round(dpr)));

  if (d.cornerDay) {
    const top = h - strip;
    for (let q = 0; q < QUARTERS; q++) {
      const v = d.cornerDay[q]!;
      if (!v) continue;
      const a = grid.left + q * pitch * columns;
      const wide = pitch * columns;
      g.fillStyle = p.ink;
      if (v === 2) g.fillRect(a, top, wide, strip);
      else if (q % 2 === 0)
        g.fillRect(
          a,
          top + Math.round(strip / 3),
          wide,
          Math.max(1, Math.round(strip / 3)),
        );
    }
  }

  const line = Math.max(2, Math.round(2 * dpr));
  const x = Math.round(xOf(grid, d.minute) - line / 2);
  g.fillStyle = p.accent;
  g.fillRect(x, 0, line, base);
  g.font = d.flag.font;
  g.textBaseline = "middle";
  const pad = Math.round(5 * dpr);
  const flagW = Math.ceil(g.measureText(d.flag.text).width) + pad * 2;
  const flagX = x + flagW > w ? x + line - flagW : x;
  g.fillRect(flagX, 0, flagW, flagH);
  g.fillStyle = p.onAccent;
  g.fillText(d.flag.text, flagX + pad, flagH / 2 + dpr * 0.5);
  return grid;
}
