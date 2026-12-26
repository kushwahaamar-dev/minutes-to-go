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

/** A toilet is a window: lit and crossed by a mullion when listed as open, curtained when nobody says, dark when shut. */
function mark(ctx: CanvasRenderingContext2D, p: Placed, look: MarkLook) {
  const h = p.size;
  const w = h * 0.78;
  const x = p.px - w / 2;
  const y = p.py - h / 2;
  ctx.globalAlpha = p.alpha;
  ctx.lineWidth = Math.max(1.5, h * 0.09);
  ctx.strokeStyle = look.edge;
  ctx.fillStyle = look.fill;
  if (p.state === "open") {
    ctx.shadowColor = look.fill;
    ctx.shadowBlur = h * 0.7;
  }
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();
  ctx.strokeStyle = look.ink;
  ctx.fillStyle = look.ink;
  ctx.lineWidth = Math.max(1.2, h * 0.07);
  if (p.state === "open") {
    ctx.beginPath();
    ctx.moveTo(p.px, y);
    ctx.lineTo(p.px, y + h);
    ctx.moveTo(x, p.py - h * 0.1);
    ctx.lineTo(x + w, p.py - h * 0.1);
    ctx.stroke();
  } else if (p.state === "unsure") {
    ctx.globalAlpha = p.alpha * 0.5;
    ctx.fillRect(x + 1, p.py, w - 2, h / 2 - 1);
  } else if (p.state === "out") {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.15, y + h * 0.85);
    ctx.lineTo(x + w * 0.85, y + h * 0.15);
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
  const { choice, marks } = furniture;
  const placed = marks.place(theme, cam);
  furniture.labels.paint(
    ctx,
    cam,
    theme,
    placed.map((p) => [
      p.px - p.size / 2,
      p.py - p.size / 2,
      p.px + p.size / 2,
      p.py + p.size / 2,
    ]),
  );
  if (choice.path) way(ctx, cam, choice.path, theme);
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
