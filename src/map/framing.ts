import { WORLD } from "../core/types.ts";
import type { Insets } from "./host.ts";
import {
  cameraOf,
  fitView,
  latOfY,
  mercatorX,
  mercatorY,
  project,
  unproject,
  type Bounds,
  type Camera,
  type View,
} from "./view.ts";

/** World units in one metre at this latitude. */
export const unitsPerMetre = (lat: number) =>
  WORLD / (40075016.686 * Math.cos((lat * Math.PI) / 180));

/** A square of `metres` across, round a point. */
export function around(lon: number, lat: number, metres: number): Bounds {
  const x = mercatorX(lon) * WORLD;
  const y = mercatorY(lat) * WORLD;
  const half = (metres / 2) * unitsPerMetre(lat);
  return { x0: x - half, y0: y - half, x1: x + half, y1: y + half };
}

/** The box that holds all points, at least `least` metres across so that a corner next to a toilet is not zoomed to the pavement. */
export function holding(points: { x: number; y: number }[], least: number): Bounds {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const b = {
    x0: Math.min(...xs),
    y0: Math.min(...ys),
    x1: Math.max(...xs),
    y1: Math.max(...ys),
  };
  const lat = latOfY((b.y0 + b.y1) / 2 / WORLD);
  const min = least * unitsPerMetre(lat);
  for (const [lo, hi] of [
    ["x0", "x1"],
    ["y0", "y1"],
  ] as const) {
    const missing = min - (b[hi] - b[lo]);
    if (missing > 0) {
      b[lo] -= missing / 2;
      b[hi] += missing / 2;
    }
  }
  return b;
}

/** The size of the map and what covers its edges. */
export interface Frame {
  width: number;
  height: number;
  insets: Insets;
}

/** Pixels of the map nothing covers: left, top, right, bottom. */
export function free(frame: Frame): [number, number, number, number] {
  const { width, height, insets: i } = frame;
  return [i.left, i.top, width - i.right, height - i.bottom];
}

/** The view that shows `box` (world units) in the part of the map that nothing covers, with `pad` pixels round it. */
export function viewFor(box: Bounds, frame: Frame, pad: number): View {
  const [x0, y0, x1, y1] = free(frame);
  return fitView(box, Math.max(1, x1 - x0), Math.max(1, y1 - y0), pad);
}

/**
 * Where a world position falls on the screen. The middle of a view is the middle of the
 * uncovered part, which is how the host places the camera.
 */
export function onScreen(
  view: View,
  frame: Frame,
  x: number,
  y: number,
): [number, number] {
  const [px, py] = project(cameraOf(view, frame.width, frame.height), x, y);
  const { left, right, top, bottom } = frame.insets;
  return [px + (left - right) / 2, py + (top - bottom) / 2];
}

/** True when every point lies in the uncovered part, at least `pad` pixels from its edge. */
export function allInSight(
  view: View,
  frame: Frame,
  points: { x: number; y: number }[],
  pad: number,
): boolean {
  const [x0, y0, x1, y1] = free(frame);
  return points.every((p) => {
    const [px, py] = onScreen(view, frame, p.x, p.y);
    return px >= x0 + pad && px <= x1 - pad && py >= y0 + pad && py <= y1 - pad;
  });
}

/** True when every point of the camera as it is lies in the uncovered part, at least `pad` pixels from its edge. */
export function allVisible(
  cam: Camera,
  frame: Frame,
  points: { x: number; y: number }[],
  pad: number,
): boolean {
  const [x0, y0, x1, y1] = free(frame);
  return points.every((p) => {
    const [px, py] = project(cam, p.x, p.y);
    return px >= x0 + pad && px <= x1 - pad && py >= y0 + pad && py <= y1 - pad;
  });
}

/** The box of what the camera shows in the part nothing covers, widened to hold a point. */
export function withView(
  cam: Camera,
  frame: Frame,
  point: { x: number; y: number },
): Bounds {
  const [x0, y0, x1, y1] = free(frame);
  const [ax, ay] = unproject(cam, x0, y0);
  const [bx, by] = unproject(cam, x1, y1);
  return {
    x0: Math.min(ax, point.x),
    y0: Math.min(ay, point.y),
    x1: Math.max(bx, point.x),
    y1: Math.max(by, point.y),
  };
}

/** From this zoom a block is long enough for the name of its street, and a way of a few metres is shown at it. */
export const STREET_ZOOM = 16.5;

/** A way takes at least this share of the free width or height, unless the zoom is already that of a street. */
export const WAY_SHARE = 0.45;

/** How far from the edge of the free part the way is kept, and how far it is put when the camera moves. */
const keepFrom = (frame: Frame) => {
  const [x0, y0, x1, y1] = free(frame);
  const put = Math.min(64, 0.18 * Math.max(1, Math.min(x1 - x0, y1 - y0)));
  return { put, keep: Math.min(40, put * 0.9) };
};

/**
 * The view that shows a way (the corner, the toilet and every bend between them) so that it can
 * be followed: whole inside the part nothing covers, and taking at least 45 percent of its width or
 * height unless the zoom is that of a street. A way of a few metres comes to the zoom of a street.
 * `way` false means there is only a place to show (a corner whose toilet is not known yet, a
 * toilet alone): it is brought into view at least at street scale. Null when the camera as it is
 * does it already, so that someone who zoomed in on the way is not moved.
 */
export function wayView(
  cam: Camera,
  frame: Frame,
  points: { x: number; y: number }[],
  way: boolean,
): View | null {
  if (points.length === 0) return null;
  const [x0, y0, x1, y1] = free(frame);
  const { put, keep } = keepFrom(frame);
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const p of points) {
    const [px, py] = project(cam, p.x, p.y);
    left = Math.min(left, px);
    right = Math.max(right, px);
    top = Math.min(top, py);
    bottom = Math.max(bottom, py);
  }
  const whole =
    left >= x0 + keep && right <= x1 - keep && top >= y0 + keep && bottom <= y1 - keep;
  const share = Math.max((right - left) / (x1 - x0), (bottom - top) / (y1 - y0));
  if (whole && (!way || share >= WAY_SHARE || cam.zoom >= STREET_ZOOM)) return null;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const box = {
    x0: Math.min(...xs),
    y0: Math.min(...ys),
    x1: Math.max(...xs),
    y1: Math.max(...ys),
  };
  const fit = viewFor(box, frame, put);
  return { ...fit, zoom: Math.min(fit.zoom, Math.max(STREET_ZOOM, cam.zoom)) };
}
