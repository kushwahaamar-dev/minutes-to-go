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
        name: new Uint16Array(keep.length),
        first: Uint32Array.from(first),
        x: Int32Array.from(px),
        y: Int32Array.from(py),
      },
      ground: streets.ground.filter((g) => g.kind === "water"),
      mapped: streets.mapped.filter(within),
    },
    list: { ...list, toilets: list.toilets.filter(within) },
    scale,
  };
}
