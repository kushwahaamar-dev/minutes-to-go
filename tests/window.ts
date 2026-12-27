import type { CityList, Streets, Toilet } from "../src/core/types.ts";
import { metresPerUnit, project } from "../src/engine/geo.ts";
import type { Town } from "./town.ts";

/** The streets, toilets and water within a square of the city, as a town of its own. */
export function windowOf(
  city: { streets: Streets; list: CityList },
  centre: [number, number],
  halfMetres: number,
): Omit<Town, "date" | "minute" | "need" | "holidays"> {
  const { streets, list } = city;
  const scale = metresPerUnit(centre[1]);
  const half = halfMetres / scale;
  const inside = (x: number, y: number) =>
    Math.abs(x - centre[0]) <= half && Math.abs(y - centre[1]) <= half;
  const jx = streets.joints.x;
  const jy = streets.joints.y;
  const renumber = new Int32Array(jx.length).fill(-1);
  const xs: number[] = [];
  const ys: number[] = [];
  jx.forEach((x, j) => {
    if (inside(x, jy[j]!)) {
      renumber[j] = xs.length;
      xs.push(x);
      ys.push(jy[j]!);
    }
  });
  const L = streets.lines;
  const keep: number[] = [];
  for (let l = 0; l < L.a.length; l++) {
    if (renumber[L.a[l]!]! >= 0 && renumber[L.b[l]!]! >= 0) keep.push(l);
  }
  const first: number[] = [];
  const px: number[] = [];
  const py: number[] = [];
  for (const l of keep) {
    first.push(px.length);
    for (let p = L.first[l]!; p < L.first[l + 1]!; p++) {
      px.push(L.x[p]!);
      py.push(L.y[p]!);
    }
  }
  first.push(px.length);
  const B = streets.barriers;
  const bfirst = [0];
  const bx: number[] = [];
  const by: number[] = [];
  for (let l = 0; l < B.first.length - 1; l++) {
    const lo = B.first[l]!;
    const hi = B.first[l + 1]!;
    const near = (k: number) =>
      Math.abs(B.x[k]! - centre[0]) <= 2 * half &&
      Math.abs(B.y[k]! - centre[1]) <= 2 * half;
    if (!Array.from({ length: hi - lo }, (_, k) => lo + k).some(near)) continue;
    for (let k = lo; k < hi; k++) {
      bx.push(B.x[k]!);
      by.push(B.y[k]!);
    }
    bfirst.push(bx.length);
  }
  const within = (t: Toilet) => {
    const [x, y] = project(t.lon, t.lat);
    return inside(x, y);
  };
  return {
    streets: {
      ...streets,
      joints: { x: Int32Array.from(xs), y: Int32Array.from(ys) },
      lines: {
        a: Uint32Array.from(keep, (l) => renumber[L.a[l]!]!),
        b: Uint32Array.from(keep, (l) => renumber[L.b[l]!]!),
        metres: Float32Array.from(keep, (l) => L.metres[l]!),
        kind: Uint8Array.from(keep, (l) => L.kind[l]!),
        name: Uint16Array.from(keep, (l) => L.name[l]!),
        first: Uint32Array.from(first),
        x: Int32Array.from(px),
        y: Int32Array.from(py),
      },
      ground: streets.ground.filter((g) => g.kind === "water"),
      barriers: {
        first: Uint32Array.from(bfirst),
        x: Int32Array.from(bx),
        y: Int32Array.from(by),
      },
      mapped: streets.mapped.filter(within),
    },
    list: { ...list, toilets: list.toilets.filter(within) },
    scale,
  };
}
