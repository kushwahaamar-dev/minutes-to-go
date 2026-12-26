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
