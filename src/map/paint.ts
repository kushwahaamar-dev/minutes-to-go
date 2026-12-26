import type { Path } from "../core/types.ts";
import type { Labels } from "./labels.ts";
import type { Marks, Placed } from "./marks.ts";
import type { MapTheme, MarkLook } from "./theme.ts";
import { project, type Camera } from "./view.ts";

/** What sits on top of the streets: the way to a door, the chosen corner, the selected toilet. */
export interface Choice {
  corner?: { x: number; y: number } | undefined;
  path?: Path | undefined;
  toilet?: number | undefined;
}

export interface Furniture {
  labels: Labels;
  marks: Marks;
  choice: Choice;
}

const TAU = Math.PI * 2;

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
}

function mark(ctx: CanvasRenderingContext2D, p: Placed, look: MarkLook) {
  const r = p.size / 2;
  ctx.globalAlpha = p.alpha;
  ctx.lineWidth = Math.max(1.5, r * 0.18);
  ctx.strokeStyle = look.edge;
  ctx.fillStyle = look.fill;
  if (p.state === "open") {
    disc(ctx, p.px, p.py, r);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = look.ink;
    ctx.lineWidth = Math.max(1.2, r * 0.16);
    disc(ctx, p.px, p.py, r * 0.42);
    ctx.stroke();
  } else if (p.state === "unsure") {
    disc(ctx, p.px, p.py, r);
    ctx.fill();
    ctx.setLineDash([r * 0.62, r * 0.42]);
    ctx.lineWidth = Math.max(1.8, r * 0.24);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = look.ink;
    disc(ctx, p.px, p.py, r * 0.16);
    ctx.fill();
  } else if (p.state === "shut") {
    disc(ctx, p.px, p.py, r);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = look.ink;
    ctx.fillRect(p.px - r * 0.5, p.py - r * 0.1, r, r * 0.2);
  } else {
    const k = r * 0.8;
    disc(ctx, p.px, p.py, k);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = look.ink;
    ctx.beginPath();
    ctx.moveTo(p.px - k * 0.4, p.py - k * 0.4);
    ctx.lineTo(p.px + k * 0.4, p.py + k * 0.4);
    ctx.moveTo(p.px + k * 0.4, p.py - k * 0.4);
    ctx.lineTo(p.px - k * 0.4, p.py + k * 0.4);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function way(ctx: CanvasRenderingContext2D, cam: Camera, path: Path, theme: MapTheme) {
  const w = theme.marks.way;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const trace = () => {
    ctx.beginPath();
    for (let i = 0; i < path.points.length; i += 2) {
      const [x, y] = project(cam, path.points[i], path.points[i + 1]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  };
  ctx.setLineDash([]);
  ctx.strokeStyle = w.casing;
  ctx.lineWidth = w.widthPx + 3;
  trace();
  ctx.stroke();
  ctx.strokeStyle = w.color;
  ctx.lineWidth = w.widthPx;
  // Stairs on the way are shown by a dotted line: the shape says it before the colour does.
  if (path.steps) ctx.setLineDash([0.1, w.widthPx * 1.8]);
  trace();
  ctx.stroke();
  ctx.setLineDash([]);
}

function corner(ctx: CanvasRenderingContext2D, x: number, y: number, look: MarkLook) {
  const r = 9;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fillStyle = look.fill;
  ctx.strokeStyle = look.edge;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "miter";
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = look.ink;
  disc(ctx, x, y, 2.2);
  ctx.fill();
}

/** Draws names, the way, toilets and the chosen corner over the streets. `ctx` is in CSS pixels. */
export function paintOverlay(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  furniture: Furniture,
  theme: MapTheme,
) {
  furniture.labels.paint(ctx, cam, theme);
  const { choice, marks } = furniture;
  if (choice.path) way(ctx, cam, choice.path, theme);
  const placed = marks.place(theme, cam);
  // Small ones first, and open ones last, so the marks that matter most are never covered.
  placed.reverse().sort((a, b) => Number(b.small) - Number(a.small));
  for (const p of placed) {
    if (p.index === choice.toilet) {
      ctx.strokeStyle = theme.marks.way.color;
      ctx.lineWidth = 2.5;
      disc(ctx, p.px, p.py, p.size / 2 + 5);
      ctx.stroke();
    }
    mark(ctx, p, theme.marks[p.state]);
  }
  if (choice.corner) {
    const [x, y] = project(cam, choice.corner.x, choice.corner.y);
    corner(ctx, x, y, theme.marks.corner);
  }
}
