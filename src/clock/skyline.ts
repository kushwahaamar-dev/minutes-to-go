import type { Day } from "../core/types.ts";
import type { Change } from "./changes.ts";
import type { Inks } from "./inks.ts";

/** The flag on the time line says the time. */
export interface Flag {
  text: string;
  font: string;
  /** 1 at the usual text size, 2 at 200 percent. */
  scale: number;
}

export interface Drawing {
  day: Day | null;
  minute: number;
  cornerDay: Uint8Array | null;
  /** The night the clocks go forward: the hour that does not exist is left empty. */
  change: Change | null;
  inks: Inks;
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

/** What the picture says, so that the page can say it too. */
export interface Drawn {
  grid: Grid;
  /** How many toilets one square stands for. */
  unit: number;
}

/**
 * The day of the city: squares of ink for the toilets listed as open in each quarter hour,
 * empty ones above them for those whose hours are not known, on the paper of that hour.
 * The square that the count only part fills is framed, filled from the bottom.
 */
export function drawSkyline(canvas: HTMLCanvasElement, d: Drawing): Drawn {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const g = canvas.getContext("2d")!;
  const k = d.inks;
  const grid = dayGrid(w, dpr);
  const { pitch, gap, columns } = grid;
  const square = pitch - gap;
  const wide = pitch * columns;
  const flagH = Math.round(17 * dpr * d.flag.scale);
  const strip = d.cornerDay ? Math.round(7 * dpr) : 0;
  const base = h - (strip ? strip + Math.round(3 * dpr) : 0);
  const rows = Math.floor((base - flagH) / pitch) - 1;
  let unit = 1;

  // the paper of each quarter hour, sunset and sunrise included
  for (let q = 0; q < QUARTERS; q++) {
    g.fillStyle = k.paper(q * 15 + 7.5);
    const from = q === 0 ? 0 : grid.left + q * wide;
    const to = q === QUARTERS - 1 ? w : grid.left + (q + 1) * wide;
    g.fillRect(from, 0, to - from, base);
  }

  if (d.day) {
    const { open, unsure } = d.day;
    let most = 1;
    for (let q = 0; q < QUARTERS; q++) most = Math.max(most, open[q]! + unsure[q]!);
    unit = unitFor(most, rows);
    const line = Math.max(1, Math.floor(dpr / 1.5));
    const frame = (x: number, y: number) => {
      g.strokeStyle = k.hollow;
      g.lineWidth = line;
      g.strokeRect(x + line / 2, y + line / 2, square - line, square - line);
    };
    for (let c = 0; c < QUARTERS * columns; c++) {
      const q = Math.floor(c / columns);
      if (d.change?.kind === "forward" && inGap(q * 15, d.change)) continue;
      const x = grid.left + c * pitch;
      const lit = open[q]! / unit;
      const whole = Math.floor(lit);
      g.fillStyle = k.ink;
      for (let r = 0; r < whole; r++)
        g.fillRect(x, base - (r + 1) * pitch + gap, square, square);
      if (lit > whole) {
        const part = Math.max(1, Math.round((lit - whole) * square));
        frame(x, base - (whole + 1) * pitch + gap);
        g.fillRect(x, base - whole * pitch - part, square, part);
      }
      const first = Math.ceil(lit);
      const empty = unsure[q]! > 0 ? Math.max(1, Math.round(unsure[q]! / unit)) : 0;
      for (let r = first; r < first + empty; r++) frame(x, base - (r + 1) * pitch + gap);
    }
  }

  if (d.change?.kind === "forward") {
    const from = xOf(grid, d.change.from);
    const to = xOf(grid, d.change.to);
    g.save();
    g.beginPath();
    g.rect(from, 0, to - from, base);
    g.clip();
    g.strokeStyle = k.hollow;
    g.lineWidth = Math.max(1, Math.round(dpr));
    const step = Math.round(7 * dpr);
    for (let x = from - base; x < to; x += step) {
      g.beginPath();
      g.moveTo(x, base);
      g.lineTo(x + base, 0);
      g.stroke();
    }
    g.restore();
  }

  g.fillStyle = k.ink;
  g.fillRect(0, base, w, Math.max(1, Math.round(dpr)));

  if (d.cornerDay) {
    const top = h - strip;
    for (let q = 0; q < QUARTERS; q++) {
      const v = d.cornerDay[q]!;
      if (v === 2 || (v === 1 && q % 2 === 0))
        g.fillRect(grid.left + q * wide, top, wide, strip);
    }
  }

  const line = Math.max(2, Math.round(1.5 * dpr));
  const x = Math.round(xOf(grid, d.minute) - line / 2);
  g.fillStyle = k.accent;
  g.fillRect(x, 0, line, base);
  g.font = d.flag.font;
  g.textBaseline = "middle";
  const pad = Math.round(5 * dpr);
  const flagW = Math.ceil(g.measureText(d.flag.text).width) + pad * 2;
  const flagX = Math.min(Math.max(0, x + flagW > w ? x + line - flagW : x), w - flagW);
  g.fillRect(flagX, 0, flagW, flagH);
  g.fillStyle = k.onAccent;
  g.fillText(d.flag.text, flagX + pad, flagH / 2 + dpr * 0.5);
  return { grid, unit };
}

const inGap = (minute: number, change: Change) =>
  minute >= change.from && minute < change.to;
