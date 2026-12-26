import type { CityList, Ground, Streets, Toilet } from "../src/core/types.ts";
import { metresPerUnit, project } from "../src/engine/geo.ts";
import { everyDay, hours, season, toilet } from "./helpers.ts";
import { rng } from "./rng.ts";
import { noBarriers, unproject } from "./town.ts";

/**
 * A city as large as the largest one we expect: a grid of streets with a few holes, a river
 * with a long ragged bank, and a toilet list with the mixture of hours New York's has.
 */
export function bigCity(
  cols = 640,
  rows = 640,
  listed = 1000,
  mapped = 450,
): { streets: Streets; list: CityList } {
  const r = rng(1);
  const [x0, y0] = project(-74.05, 40.62);
  const scale = metresPerUnit(y0);
  const dx = 90 / scale;
  const dy = 110 / scale;
  const n = cols * rows;
  const jx = new Int32Array(n);
  const jy = new Int32Array(n);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      jx[j * cols + i] = Math.round(x0 + i * dx + ((r() - 0.5) * 20) / scale);
      jy[j * cols + i] = Math.round(y0 + j * dy + ((r() - 0.5) * 20) / scale);
    }
  }
  const a: number[] = [];
  const b: number[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      if (i + 1 < cols && r() < 0.93) (a.push(k), b.push(k + 1));
      if (j + 1 < rows && r() < 0.93) (a.push(k), b.push(k + cols));
    }
  }
  const lines = a.length;
  const metres = new Float32Array(lines);
  const first = new Uint32Array(lines + 1);
  const px = new Int32Array(lines * 2);
  const py = new Int32Array(lines * 2);
  const kind = new Uint8Array(lines);
  for (let l = 0; l < lines; l++) {
    first[l] = 2 * l;
    px[2 * l] = jx[a[l]!]!;
    py[2 * l] = jy[a[l]!]!;
    px[2 * l + 1] = jx[b[l]!]!;
    py[2 * l + 1] = jy[b[l]!]!;
    metres[l] =
      Math.hypot(px[2 * l + 1]! - px[2 * l]!, py[2 * l + 1]! - py[2 * l]!) * scale;
    kind[l] = r() < 0.03 ? 3 : r() < 0.1 ? 2 : 0;
  }
  first[lines] = 2 * lines;

  // A river with a ragged bank of 30,000 points along the east edge of the grid.
  const bank: number[] = [];
  const east = x0 + (cols + 3) * dx;
  for (let k = 0; k < 30_000; k++)
    bank.push(
      Math.round(east + (Math.sin(k / 40) * 300) / scale),
      Math.round(y0 + (k / 30_000) * rows * dy),
    );
  const ground: Ground[] = [
    {
      kind: "water",
      rings: [
        Int32Array.from([
          ...bank,
          east + 2000 / scale,
          y0 + rows * dy,
          east + 2000 / scale,
          y0,
        ]),
      ],
    },
  ];

  const make = (id: string, from: "list" | "osm"): Toilet => {
    const l = Math.floor(r() * lines);
    const f = r();
    const x = px[2 * l]! + f * (px[2 * l + 1]! - px[2 * l]!) + ((r() - 0.5) * 60) / scale;
    const y = py[2 * l]! + f * (py[2 * l + 1]! - py[2 * l]!) + ((r() - 0.5) * 60) / scale;
    const [lon, lat] = unproject(x, y);
    const h =
      r() < 0.25
        ? hours([season(everyDay(0, 24))])
        : hours([
            season(everyDay(8 + Math.floor(r() * 2), 16 + Math.floor(r() * 8)), {
              outside: r() < 0.5 ? "unsure" : "shut",
            }),
          ]);
    return toilet(h, {
      id,
      from,
      lon,
      lat,
      access: r() < 0.9 ? "public" : "ask",
      stepFree: r() < 0.6 ? true : null,
      touched: "2026-06-01",
    });
  };
  const toilets = Array.from({ length: listed }, (_, i) => make(`L${i}`, "list"));
  const osm = Array.from({ length: mapped }, (_, i) => make(`O${i}`, "osm"));
  return {
    streets: {
      city: "new-york",
      made: "2026-12-01",
      joints: { x: jx, y: jy },
      lines: {
        a: Uint32Array.from(a),
        b: Uint32Array.from(b),
        metres,
        kind,
        name: new Uint16Array(lines),
        first,
        x: px,
        y: py,
      },
      names: [""],
      ground,
      barriers: noBarriers,
      labels: [],
      spots: [],
      mapped: osm,
    },
    list: {
      city: "new-york",
      list: {
        title: "T",
        owner: "O",
        url: "u",
        licence: "l",
        licenceUrl: "u",
        credit: "c",
        fetched: "2026-12-20",
        changed: null,
        report: null,
      },
      toilets,
    },
  };
}
