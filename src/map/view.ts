import { WORLD } from "../core/types.ts";

/** Where the camera looks. Zoom 0 puts the whole world into 512 CSS pixels. */
export interface View {
  lon: number;
  lat: number;
  zoom: number;
}

export interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** The camera as the layers use it: centre in 0..1 web mercator, size in CSS pixels. */
export interface Camera {
  cx: number;
  cy: number;
  zoom: number;
  width: number;
  height: number;
}

const TILE = 512;

export const mercatorX = (lon: number) => (lon + 180) / 360;
export const mercatorY = (lat: number) =>
  0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI);
export const lonOfX = (x: number) => x * 360 - 180;
export const latOfY = (y: number) =>
  (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;

export const pxPerUnit = (zoom: number) => TILE * 2 ** zoom;

export function cameraOf(view: View, width: number, height: number): Camera {
  return {
    cx: mercatorX(view.lon),
    cy: mercatorY(view.lat),
    zoom: view.zoom,
    width,
    height,
  };
}

/** World position (the contract's integers) to CSS pixels on the picture. */
export function project(cam: Camera, x: number, y: number): [number, number] {
  const s = pxPerUnit(cam.zoom);
  return [
    (x / WORLD - cam.cx) * s + cam.width / 2,
    (y / WORLD - cam.cy) * s + cam.height / 2,
  ];
}

export function unproject(cam: Camera, px: number, py: number): [number, number] {
  const s = pxPerUnit(cam.zoom);
  return [
    (cam.cx + (px - cam.width / 2) / s) * WORLD,
    (cam.cy + (py - cam.height / 2) / s) * WORLD,
  ];
}

/** Ground metres in one CSS pixel at the middle of the picture. */
export function metresPerPx(cam: Camera): number {
  const lat = (latOfY(cam.cy) * Math.PI) / 180;
  return (40075016.686 * Math.cos(lat)) / pxPerUnit(cam.zoom);
}

/** Maps web mercator 0..1 to clip space, column by column. */
export function mainMatrix(cam: Camera, out = new Float64Array(16)): Float64Array {
  const s = pxPerUnit(cam.zoom);
  out.fill(0);
  out[0] = (2 * s) / cam.width;
  out[5] = (-2 * s) / cam.height;
  out[10] = 1;
  out[15] = 1;
  out[12] = (-cam.cx * 2 * s) / cam.width;
  out[13] = (cam.cy * 2 * s) / cam.height;
  return out;
}

/**
 * Takes positions counted in world units from `origin` to clip space. The sum with
 * the origin is done here, in doubles, so the card only sees small numbers.
 */
export function matrixFrom(
  main: ArrayLike<number>,
  origin: { x: number; y: number },
  out = new Float32Array(16),
): Float32Array {
  const ox = origin.x / WORLD;
  const oy = origin.y / WORLD;
  for (let r = 0; r < 4; r++) {
    out[r] = main[r] / WORLD;
    out[4 + r] = main[4 + r] / WORLD;
    out[8 + r] = main[8 + r];
    out[12 + r] = main[12 + r] + ox * main[r] + oy * main[4 + r];
  }
  return out;
}

/** The view that shows `bounds` (world units) in a picture of this size with `pad` pixels around. */
export function fitView(bounds: Bounds, width: number, height: number, pad = 0): View {
  const w = Math.max(1e-9, (bounds.x1 - bounds.x0) / WORLD);
  const h = Math.max(1e-9, (bounds.y1 - bounds.y0) / WORLD);
  const zoom = Math.log2(Math.min((width - 2 * pad) / w, (height - 2 * pad) / h) / TILE);
  return {
    lon: lonOfX((bounds.x0 + bounds.x1) / 2 / WORLD),
    lat: latOfY((bounds.y0 + bounds.y1) / 2 / WORLD),
    zoom,
  };
}
