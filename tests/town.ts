import {
  WORLD,
  type CityList,
  type Ground,
  type Need,
  type Polylines,
  type Streets,
  type Toilet,
} from "../src/core/types.ts";
import { metresPerUnit, project } from "../src/engine/geo.ts";
import { addDays } from "../src/hours/index.ts";
import { everyDay, hours, season, toilet } from "./helpers.ts";
import { randomHours } from "./randomHours.ts";
import { between, pick, type Rng } from "./rng.ts";

export const noBarriers: Polylines = {
  first: new Uint32Array(1),
  x: new Int32Array(0),
  y: new Int32Array(0),
};

export function unproject(x: number, y: number): [lon: number, lat: number] {
  const lon = (x / WORLD) * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / WORLD))) * 180) / Math.PI;
  return [lon, lat];
}

export interface Town {
  streets: Streets;
  list: CityList;
  date: string;
  minute: number;
  need: Need;
  /** Metres in one map unit here. */
  scale: number;
  /** The city's public holidays as dates, for the solver; the French ones when left out. */
  holidays?: Set<string>;
}

export const ORIGIN = project(-74.0, 40.7);

export function streetsOf(
  joints: [number, number][],
  lines: {
    a: number;
    b: number;
    kind: number;
    pts: [number, number][];
    metres: number;
  }[],
  ground: Ground[],
  mapped: Toilet[],
  barriers: Polylines = noBarriers,
): Streets {
  const x: number[] = [];
  const y: number[] = [];
  const first: number[] = [];
  for (const l of lines) {
    first.push(x.length);
    for (const [px, py] of l.pts) {
      x.push(px);
      y.push(py);
    }
  }
  first.push(x.length);
  return {
    city: "paris",
    made: "2026-12-01",
    joints: {
      x: Int32Array.from(joints.map((j) => j[0])),
      y: Int32Array.from(joints.map((j) => j[1])),
    },
    lines: {
      a: Uint32Array.from(lines.map((l) => l.a)),
      b: Uint32Array.from(lines.map((l) => l.b)),
      metres: Float32Array.from(lines.map((l) => l.metres)),
      kind: Uint8Array.from(lines.map((l) => l.kind)),
      name: new Uint16Array(lines.length),
      first: Uint32Array.from(first),
      x: Int32Array.from(x),
      y: Int32Array.from(y),
    },
    names: [""],
    ground,
    barriers,
    labels: [],
    spots: [],
    mapped,
  };
}

function distToSegments(streets: Streets, px: number, py: number): number {
  const { x, y, first } = streets.lines;
  let best = Infinity;
  for (let l = 0; l < first.length - 1; l++) {
    for (let p = first[l]!; p < first[l + 1]! - 1; p++) {
      const dx = x[p + 1]! - x[p]!;
      const dy = y[p + 1]! - y[p]!;
      const u = Math.max(
        0,
        Math.min(1, ((px - x[p]!) * dx + (py - y[p]!) * dy) / (dx * dx + dy * dy || 1)),
      );
      best = Math.min(best, Math.hypot(px - x[p]! - u * dx, py - y[p]! - u * dy));
    }
  }
  return best;
}

/** A date some days before this one, never a 29 February. */
function untouchedSince(date: string, days: number): string {
  const d = addDays(date, -days);
  return d.endsWith("02-29") ? addDays(d, 1) : d;
}

const friendly = (r: Rng) =>
  pick(r, [
    () => hours([season(everyDay(0, 24))]),
    () => hours([season(everyDay(8, 20))]),
    () =>
      hours([season(everyDay(6, 22), { from: "04-01", to: "10-31", outside: "unsure" })]),
    () =>
      hours([season(everyDay(10, 26))], {
        holidays: pick(r, [null, "same", "shut"] as const),
      }),
    () => randomHours(r),
    () => randomHours(r),
  ])();

/**
 * A small made-up town: a jittered grid of streets some of which are missing, some
 * stairs, sometimes a river, a handful of toilets with strange hours. Nothing is placed
 * near the edge of a rule (60 m to a street, 40 m between two toilets) so the two solvers
 * cannot differ over a rounding.
 */
export function makeTown(r: Rng): Town {
  const scale = metresPerUnit(ORIGIN[1]);
  const u = (m: number) => m / scale;
  const cols = 3 + Math.floor(r() * 4);
  const rows = 3 + Math.floor(r() * 4);
  const spacing = between(r, 70, 130);
  const joints: [number, number][] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      joints.push([
        Math.round(ORIGIN[0] + u(i * spacing + between(r, -15, 15))),
        Math.round(ORIGIN[1] + u(j * spacing + between(r, -15, 15))),
      ]);
    }
  }
  const lines: Parameters<typeof streetsOf>[1] = [];
  const connect = (a: number, b: number) => {
    const [ax, ay] = joints[a]!;
    const [bx, by] = joints[b]!;
    const pts: [number, number][] = [[ax, ay]];
    if (r() < 0.4) {
      pts.push([
        Math.round((ax + bx) / 2 + u(between(r, -20, 20))),
        Math.round((ay + by) / 2 + u(between(r, -20, 20))),
      ]);
    }
    pts.push([bx, by]);
    let len = 0;
    for (let k = 1; k < pts.length; k++)
      len += Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]);
    const kind = pick(r, [0, 0, 0, 1, 2, 3, 4, 5]);
    lines.push({ a, b, kind, pts, metres: len * scale * between(r, 1, 1.15) });
  };
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      if (i + 1 < cols && r() < 0.85) connect(k, k + 1);
      if (j + 1 < rows && r() < 0.85) connect(k, k + cols);
      if (i + 1 < cols && j + 1 < rows && r() < 0.08) connect(k, k + cols + 1);
    }
  }
  if (lines.length === 0) connect(0, 1);

  const ground: Ground[] = [];
  if (r() < 0.4) {
    const x0 = Math.round(ORIGIN[0] + u((cols - 1) * spacing * between(r, 0.3, 0.6)));
    const w = Math.round(u(between(r, 10, 30)));
    const y0 = Math.round(ORIGIN[1] - u(100));
    const y1 = Math.round(ORIGIN[1] + u(rows * spacing + 100));
    ground.push({
      kind: "water",
      rings: [Int32Array.from([x0, y0, x0 + w, y0, x0 + w, y1, x0, y1])],
    });
  }

  // sometimes a road cars only, running the length of the town on a slant
  let barriers = noBarriers;
  if (r() < 0.35) {
    const bx = ORIGIN[0] + u((cols - 1) * spacing * between(r, 0.2, 0.8));
    const lean = u(between(r, -40, 40));
    const y0 = ORIGIN[1] - u(100);
    const y1 = ORIGIN[1] + u(rows * spacing + 100);
    barriers = {
      first: Uint32Array.from([0, 3]),
      x: Int32Array.from([bx, bx + lean, bx].map(Math.round)),
      y: Int32Array.from([y0, (y0 + y1) / 2, y1].map(Math.round)),
    };
  }

  const date = addDays("2027-01-01", Math.floor(r() * 364));
  const draft = streetsOf(joints, lines, ground, [], barriers);
  const placed: [number, number][] = [];
  const toilets: Toilet[] = [];
  const mapped: Toilet[] = [];
  const make = (id: string, x: number, y: number, from: "list" | "osm"): Toilet => {
    const [lon, lat] = unproject(x, y);
    const t = toilet(friendly(r), {
      id,
      from,
      lon,
      lat,
      working: r() < 0.92,
      access: pick(r, [
        "public",
        "public",
        "public",
        "public",
        "ask",
        "customers",
      ] as const),
      urinalOnly: r() < 0.08,
      stepFree: pick(r, [true, true, false, null] as const),
      free: pick(r, [true, true, false, null] as const),
      baby: pick(r, [true, false, null] as const),
      touched: r() < 0.3 ? null : untouchedSince(date, Math.floor(r() * 1500)),
    });
    return t;
  };
  const nToilets = 2 + Math.floor(r() * 8);
  for (let tries = 0; toilets.length < nToilets && tries < 200; tries++) {
    const l = Math.floor(r() * lines.length);
    const pts = lines[l]!.pts;
    const k = Math.floor(r() * (pts.length - 1));
    const f = r();
    const bx = pts[k]![0] + f * (pts[k + 1]![0] - pts[k]![0]);
    const by = pts[k]![1] + f * (pts[k + 1]![1] - pts[k]![1]);
    const away = r() < 0.85 ? between(r, 0, 45) : between(r, 90, 160);
    const ang = r() * 2 * Math.PI;
    const x = Math.round(bx + u(away) * Math.cos(ang));
    const y = Math.round(by + u(away) * Math.sin(ang));
    const near = distToSegments(draft, x, y) * scale;
    if (near > 54 && near < 66) continue;
    if (placed.some(([px, py]) => Math.hypot(px - x, py - y) * scale < 100)) continue;
    placed.push([x, y]);
    toilets.push(make(`L${toilets.length}`, x, y, "list"));
  }
  const nOsm = Math.floor(r() * 4);
  for (let tries = 0; mapped.length < nOsm && tries < 100; tries++) {
    let x: number;
    let y: number;
    if (r() < 0.5 && placed.length > 0) {
      const [px, py] = pick(r, placed);
      x = Math.round(px + u(between(r, -8, 8)));
      y = Math.round(py + u(between(r, -8, 8)));
    } else {
      x = Math.round(ORIGIN[0] + u(between(r, 0, cols * spacing)));
      y = Math.round(ORIGIN[1] + u(between(r, 0, rows * spacing)));
    }
    const near = distToSegments(draft, x, y) * scale;
    if (near > 54 && near < 66) continue;
    if (
      placed.some(
        ([px, py]) =>
          Math.hypot(px - x, py - y) * scale > 20 &&
          Math.hypot(px - x, py - y) * scale < 100,
      )
    )
      continue;
    mapped.push(make(`O${mapped.length}`, x, y, "osm"));
  }

  return {
    streets: { ...draft, mapped },
    list: {
      city: "paris",
      list: {
        title: "T",
        owner: "O",
        url: "u",
        licence: "l",
        licenceUrl: "u",
        credit: "c",
        fetched: addDays(
          date,
          -Math.floor(r() < 0.1 ? between(r, 300, 420) : between(r, 0, 60)),
        ),
        changed: null,
        report: null,
      },
      toilets,
    },
    date,
    minute: Math.floor(r() * 1440),
    need: {
      minutes: pick(r, [2, 3, 5, 10, 15]),
      pace: pick(r, [1.2, 0.8]),
      stepFree: r() < 0.25,
      free: r() < 0.25,
      baby: r() < 0.2,
    },
    scale,
  };
}
