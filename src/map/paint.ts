import type { Path } from "../core/types.ts";
import { Labels, overlaps, type Box } from "./labels.ts";
import { Marks, type Placed } from "./marks.ts";
import type { Insets } from "./host.ts";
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
  /** What covers the map and names keep clear of: the credit, the buttons, the sheet. CSS pixels. */
  clear: Box[];
}

export const furnish = (): Furniture => ({
  labels: new Labels(),
  marks: new Marks(),
  choice: {},
  clear: [],
});

const TAU = Math.PI * 2;

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
}

/**
 * A toilet is a small window with an ink frame: white when listed as open and crossed by a
 * mullion, the frame alone when the hours are not known, filled with ink when listed as shut.
 */
function mark(ctx: CanvasRenderingContext2D, p: Placed, look: MarkLook) {
  const h = p.size;
  const w = h * 0.8;
  const x = p.px - w / 2;
  const y = p.py - h / 2;
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = look.fill;
  ctx.strokeStyle = look.edge;
  ctx.lineWidth =
    p.state === "open"
      ? Math.max(1.5, h * 0.12)
      : p.state === "unsure"
        ? Math.max(1.25, h * 0.08)
        : 1;
  ctx.lineJoin = "miter";
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();
  if (p.state === "open" && h >= 10) {
    ctx.strokeStyle = look.ink;
    ctx.lineWidth = Math.max(1.3, h * 0.1);
    ctx.beginPath();
    ctx.moveTo(p.px, y);
    ctx.lineTo(p.px, y + h);
    if (h >= 13) {
      ctx.moveTo(x, p.py);
      ctx.lineTo(x + w, p.py);
    }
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

const CORNER = 9;

/** Below this zoom the windows drawn are a thinned sample of the city's, and names may take their room. */
const SAMPLE_UNTIL = 12;

function corner(ctx: CanvasRenderingContext2D, x: number, y: number, look: MarkLook) {
  const r = CORNER;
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
  const box = (p: Placed): Box => [
    p.px - p.size / 2,
    p.py - p.size / 2,
    p.px + p.size / 2,
    p.py + p.size / 2,
  ];
  // Names push the small marks aside. A toilet listed as open stays, unless there are hundreds and the
  // city is so small on the screen that its windows are a sample, and a name is worth more than one of them.
  const sample = cam.zoom < SAMPLE_UNTIL && !marks.fewOpen(theme);
  const firm = (p: Placed) => p.state === "open" && !p.small && !sample;
  const taken: Box[] = [...furniture.clear, ...placed.filter(firm).map(box)];
  if (choice.corner) {
    const [x, y] = project(cam, choice.corner.x, choice.corner.y);
    taken.push([x - CORNER, y - CORNER, x + CORNER, y + CORNER]);
  }
  const names = furniture.labels.paint(ctx, cam, theme, taken);
  marks.hide(
    placed
      .filter(
        (p) =>
          !firm(p) && p.index !== choice.toilet && names.some((n) => overlaps(box(p), n)),
      )
      .map((p) => p.index),
  );
  const visible = placed.filter((p) => !marks.hidden.has(p.index));
  if (choice.path) way(ctx, cam, choice.path, theme);
  // Small ones first, and open ones last, so the marks that matter most are never covered.
  visible.reverse().sort((a, b) => Number(b.small) - Number(a.small));
  for (const p of visible) {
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

/** The boxes of the map's edges that something covers. */
export function coveredBy(width: number, height: number, i: Insets): Box[] {
  const out: Box[] = [];
  if (i.top > 0) out.push([0, 0, width, i.top]);
  if (i.bottom > 0) out.push([0, height - i.bottom, width, height]);
  if (i.left > 0) out.push([0, 0, i.left, height]);
  if (i.right > 0) out.push([width - i.right, 0, width, height]);
  return out;
}
