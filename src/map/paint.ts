import type { Path } from "../core/types.ts";
import { Labels, overlaps, type Box } from "./labels.ts";
import type { Placed as PlacedStreet } from "./streetNames.ts";
import { StreetNamesLater } from "./streetNamesLater.ts";
import { Marks, type Placed } from "./marks.ts";
import type { Insets } from "./host.ts";
import type { MapTheme, MarkLook } from "./theme.ts";
import { project, type Camera } from "./view.ts";
import { blockAt, windowAt } from "./window.ts";

/** What sits on top of the streets: the way to a door, the chosen corner, the selected toilet. */
export interface Choice {
  corner?: { x: number; y: number } | undefined;
  path?: Path | undefined;
  toilet?: number | undefined;
}

export interface Furniture {
  labels: Labels;
  streets: StreetNamesLater;
  marks: Marks;
  choice: Choice;
  /** What covers the map and names keep clear of: the credit, the buttons, the sheet. CSS pixels. */
  clear: Box[];
}

export const furnish = (): Furniture => ({
  labels: new Labels(),
  streets: new StreetNamesLater(),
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
 * A toilet is a small window with an ink frame: white and crossed by a mullion when listed as
 * open, the frame alone when the hours are not known, a block of ink when listed as shut.
 */
function mark(ctx: CanvasRenderingContext2D, p: Placed, look: MarkLook, ratio: number) {
  ctx.globalAlpha = p.alpha;
  if (p.state === "open" || p.state === "unsure") {
    const { outer, panes } = windowAt(p.px, p.py, p.size, ratio, p.state === "open");
    ctx.fillStyle = look.edge;
    ctx.fillRect(outer.x, outer.y, outer.w, outer.h);
    ctx.fillStyle = look.fill;
    for (const pane of panes) ctx.fillRect(pane.x, pane.y, pane.w, pane.h);
  } else {
    const block = blockAt(p.px, p.py, p.size, ratio);
    ctx.fillStyle = look.fill;
    ctx.fillRect(block.x, block.y, block.w, block.h);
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

/** A name stays this far from the chosen toilet, the corner and the way. */
const KEEP_OFF = 28;

/** Boxes round what the visitor chose, so that no name stands near it: the corner, the toilet, and the way every few pixels. */
function chosenRoom(cam: Camera, choice: Choice, marks: Marks): Box[] {
  const out: Box[] = [];
  const near = (x: number, y: number) =>
    out.push([x - KEEP_OFF, y - KEEP_OFF, x + KEEP_OFF, y + KEEP_OFF]);
  if (choice.corner) near(...project(cam, choice.corner.x, choice.corner.y));
  const toilet = choice.toilet !== undefined ? marks.at(choice.toilet) : undefined;
  if (toilet) near(...project(cam, toilet.x, toilet.y));
  const path = choice.path?.points;
  if (path) {
    let [px, py] = project(cam, path[0]!, path[1]!);
    near(px, py);
    for (let i = 2; i < path.length; i += 2) {
      const [x, y] = project(cam, path[i]!, path[i + 1]!);
      const steps = Math.ceil(Math.hypot(x - px, y - py) / (KEEP_OFF / 2));
      for (let k = 1; k <= steps; k++)
        near(px + ((x - px) * k) / steps, py + ((y - py) * k) / steps);
      [px, py] = [x, y];
    }
  }
  return out;
}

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
): { names: Box[]; streets: PlacedStreet[] } {
  const { choice, marks } = furniture;
  const ratio = ctx.getTransform().a;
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
  // Nothing the visitor chose is written over, and no mark stands under the credit, the buttons or the sheet.
  const chosen = chosenRoom(cam, choice, marks);
  const taken: Box[] = [...furniture.clear, ...chosen, ...placed.filter(firm).map(box)];
  const names = furniture.labels.paint(ctx, cam, theme, taken);
  const covered = (p: Placed) => furniture.clear.some((c) => overlaps(box(p), c));
  marks.hide(
    placed
      .filter(
        (p) =>
          p.index !== choice.toilet &&
          (covered(p) || (!firm(p) && names.some((n) => overlaps(box(p), n)))),
      )
      .map((p) => p.index),
  );
  const visible = placed.filter((p) => !marks.hidden.has(p.index));
  const streets = furniture.streets.paint(ctx, cam, theme, [
    ...furniture.clear,
    ...chosen,
    ...names,
    ...visible.map(box),
  ]);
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
    mark(ctx, p, theme.marks[p.state], ratio);
  }
  if (choice.corner) {
    const [x, y] = project(cam, choice.corner.x, choice.corner.y);
    corner(ctx, x, y, theme.marks.corner);
  }
  return { names, streets };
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
