import { WORLD } from "../core/types.ts";

const EARTH = 40_075_016.686;

export function project(lon: number, lat: number): [x: number, y: number] {
  const s = Math.sin((lat * Math.PI) / 180);
  const x = ((lon + 180) / 360) * WORLD;
  const y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * WORLD;
  return [Math.round(x), Math.round(y)];
}

/** Ground metres in one map unit at this y: units shrink towards the poles. */
export function metresPerUnit(y: number): number {
  const lat = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / WORLD)));
  return (EARTH / WORLD) * Math.cos(lat);
}
