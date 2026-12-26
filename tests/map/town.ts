import {
  LINE_KINDS,
  WORLD,
  type Ground,
  type Label,
  type LineKind,
  type Network,
  type State,
  type Streets,
  type Toilet,
  type Week,
} from "../../src/core/types.ts";
import { noBarriers } from "../town.ts";
import { latOfY, lonOfX, mercatorX, mercatorY } from "../../src/map/view.ts";

/** A made-up town that fits the contract: a gridded island with a river, a park and a few oddities. */

export interface TownOptions {
  cols?: number;
  rows?: number;
  /** Metres between streets. */
  spacing?: number;
  seed?: number;
  toilets?: number;
}

export interface Town {
  streets: Streets;
  network: Network;
  /** The state of every toilet in the network at a minute of the day. */
  statesAt(minute: number): State[];
}

const LON = 8.54;
const LAT = 47.37;
const M_PER_DEG_LAT = 111_320;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Metres east and north of the middle of town to the contract's world units. */
export function place(east: number, north: number): [number, number] {
  const lat = LAT + north / M_PER_DEG_LAT;
  const lon = LON + east / (M_PER_DEG_LAT * Math.cos((LAT * Math.PI) / 180));
  return [Math.round(mercatorX(lon) * WORLD), Math.round(mercatorY(lat) * WORLD)];
}

interface Edge {
  a: number;
  b: number;
  kind: LineKind;
  /** Extra points between the ends, in metres. */
  via: [number, number][];
}

interface Schedule {
  from: number;
  to: number;
  flavour: "list" | "unsure" | "out" | "urinal";
}

export function makeTown(options: TownOptions = {}): Town {
  const cols = options.cols ?? 26;
  const rows = options.rows ?? 20;
  const gap = options.spacing ?? 90;
  const random = rng(options.seed ?? 7);
  const width = cols * gap;
  const height = rows * gap;

  const px: number[] = [];
  const py: number[] = [];
  const at = new Int32Array(cols * rows).fill(-1);
  const riverX = (y: number) => width * (0.62 + 0.05 * Math.sin((y / height) * 7));
  const inRiver = (x: number, y: number) =>
    Math.abs(x - width / 2 - riverX(y) + width / 2) < gap * 0.7;
  const inIsland = (x: number, y: number) =>
    ((x - width / 2) / (width * 0.52)) ** 2 + ((y - height / 2) / (height * 0.52)) ** 2 <
    1;
  const park = { x0: width * 0.2, x1: width * 0.36, y0: height * 0.3, y1: height * 0.55 };
  const inPark = (x: number, y: number) =>
    x > park.x0 && x < park.x1 && y > park.y0 && y < park.y1;

  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = i * gap + (random() - 0.5) * gap * 0.25;
      const y = j * gap + (random() - 0.5) * gap * 0.25;
      if (!inIsland(x, y) || inRiver(x, y)) continue;
      at[j * cols + i] = px.length;
      px.push(x - width / 2);
      py.push(y - height / 2);
    }

  const edges: Edge[] = [];
  const link = (u: number, v: number, kind: LineKind) => {
    if (u < 0 || v < 0) return;
    const [x0, y0] = [px[u], py[u]];
    const [x1, y1] = [px[v], py[v]];
    const bend = (random() - 0.5) * gap * 0.3;
    const via: [number, number][] =
      random() < 0.5
        ? [
            [
              (x0 + x1) / 2 - ((y1 - y0) * bend) / gap,
              (y0 + y1) / 2 + ((x1 - x0) * bend) / gap,
            ],
          ]
        : [];
    edges.push({ a: u, b: v, kind, via });
  };
  const kindAt = (i: number, j: number, vertical: boolean): LineKind => {
    const x = px[at[j * cols + i]] + width / 2;
    const y = py[at[j * cols + i]] + height / 2;
    if (inPark(x, y)) return "path";
    if ((vertical ? i : j) % 6 === 0) return "main";
    return "street";
  };
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const u = at[j * cols + i];
      if (u < 0) continue;
      if (i + 1 < cols && at[j * cols + i + 1] >= 0 && random() > 0.06)
        link(u, at[j * cols + i + 1], kindAt(i, j, false));
      if (j + 1 < rows && at[(j + 1) * cols + i] >= 0 && random() > 0.06)
        link(u, at[(j + 1) * cols + i], kindAt(i, j, true));
      if (i + 1 < cols && j + 1 < rows && at[(j + 1) * cols + i + 1] >= 0) {
        const x = px[u] + width / 2;
        const y = py[u] + height / 2;
        if (inPark(x, y) || (i + j) % 11 === 0)
          link(u, at[(j + 1) * cols + i + 1], inPark(x, y) ? "path" : "street");
      }
    }
  // Bridges over the river, and a flight of steps.
  for (const j of [
    Math.floor(rows * 0.3),
    Math.floor(rows * 0.5),
    Math.floor(rows * 0.7),
  ]) {
    let left = -1;
    let right = -1;
    for (let i = 0; i < cols; i++) {
      const u = at[j * cols + i];
      if (u < 0) continue;
      if (px[u] + width / 2 < riverX(py[u] + height / 2)) left = u;
      else if (right < 0) right = u;
    }
    if (left >= 0 && right >= 0) link(left, right, "bridge");
  }
  const flight = edges.findIndex((e) => e.kind === "street" && e.a % 17 === 0);
  if (flight >= 0) edges[flight].kind = "steps";

  // Toilets: some at a street corner, some in the middle of a street.
  const count = options.toilets ?? 42;
  const schedules: Schedule[] = [];
  const toiletSpec: { edge: number; at: number; spur: number }[] = [];
  const chosen = new Set<number>();
  while (toiletSpec.length < count && chosen.size < edges.length) {
    const e = Math.floor(random() * edges.length);
    if (chosen.has(e) || edges[e].kind === "path") continue;
    chosen.add(e);
    toiletSpec.push({
      edge: e,
      at: toiletSpec.length % 3 === 0 ? 0 : 0.35 + random() * 0.3,
      spur: 5 + random() * 25,
    });
  }
  const flavours: Schedule["flavour"][] = [
    "list",
    "list",
    "list",
    "unsure",
    "list",
    "out",
    "list",
    "urinal",
  ];
  const windows: [number, number][] = [
    [480, 1020],
    [0, 1440],
    [600, 1320],
    [540, 960],
    [420, 1380],
    [720, 1560],
  ];
  toiletSpec.forEach((_, i) => {
    const [from, to] = windows[i % windows.length];
    schedules.push({ from, to, flavour: flavours[i % flavours.length] });
  });

  // Lines in contract form. A toilet in the middle of a street splits it at a new joint.
  const jointX: number[] = [];
  const jointY: number[] = [];
  const toJoint = (x: number, y: number) => {
    const [wx, wy] = place(x, y);
    jointX.push(wx);
    jointY.push(wy);
    return jointX.length - 1;
  };
  px.forEach((x, i) => toJoint(x, py[i]));
  const toiletJoint = new Int32Array(toiletSpec.length).fill(-1);
  const split = new Map<number, { joint: number; fraction: number }>();
  toiletSpec.forEach((t, i) => {
    const e = edges[t.edge];
    if (t.at === 0) {
      toiletJoint[i] = e.a;
      return;
    }
    const x = px[e.a] + (px[e.b] - px[e.a]) * t.at;
    const y = py[e.a] + (py[e.b] - py[e.a]) * t.at;
    const j = toJoint(x, y);
    split.set(i, { joint: j, fraction: t.at });
    toiletJoint[i] = j;
  });

  const la: number[] = [];
  const lb: number[] = [];
  const lk: number[] = [];
  const lm: number[] = [];
  const first: number[] = [0];
  const lx: number[] = [];
  const ly: number[] = [];
  const emit = (a: number, b: number, kind: LineKind, pts: [number, number][]) => {
    la.push(a);
    lb.push(b);
    lk.push(LINE_KINDS.indexOf(kind));
    let metres = 0;
    pts.forEach(([x, y], i) => {
      if (i > 0) metres += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
      const [wx, wy] =
        i === 0
          ? [jointX[a], jointY[a]]
          : i === pts.length - 1
            ? [jointX[b], jointY[b]]
            : place(x, y);
      lx.push(wx);
      ly.push(wy);
    });
    lm.push(metres);
    first.push(lx.length);
  };
  const splitsOf = new Map<number, number[]>();
  toiletSpec.forEach((t, i) => {
    if (!split.has(i)) return;
    if (!splitsOf.has(t.edge)) splitsOf.set(t.edge, []);
    splitsOf.get(t.edge)!.push(i);
  });
  edges.forEach((e, k) => {
    const path: [number, number][] = [[px[e.a], py[e.a]], ...e.via, [px[e.b], py[e.b]]];
    const cuts = (splitsOf.get(k) ?? []).sort(
      (p, q) => split.get(p)!.fraction - split.get(q)!.fraction,
    );
    if (cuts.length === 0) return emit(e.a, e.b, e.kind, path);
    // One toilet to split on a street: cut the straight line, keep the bend on the longer half.
    const t = split.get(cuts[0])!;
    const x = px[e.a] + (px[e.b] - px[e.a]) * t.fraction;
    const y = py[e.a] + (py[e.b] - py[e.a]) * t.fraction;
    emit(e.a, t.joint, e.kind, [
      [px[e.a], py[e.a]],
      [x, y],
    ]);
    emit(t.joint, e.b, e.kind, [[x, y], ...e.via, [px[e.b], py[e.b]]]);
  });

  // Toilet entries on the contract's terms.
  const week = (from: number, to: number): Week => [
    [[from, to]],
    [[from, to]],
    [[from, to]],
    [[from, to]],
    [[from, to]],
    [[from, to]],
    [[from, to]],
  ];
  const toilets: Toilet[] = schedules.map((s, i) => {
    const j = toiletJoint[i];
    return {
      id: `t${i}`,
      from: "list",
      name: `Toilet ${i + 1}`,
      where: null,
      lon: lonOfX(jointX[j] / WORLD),
      lat: latOfY(jointY[j] / WORLD),
      kind: "street",
      working: s.flavour !== "out",
      note: null,
      hours:
        s.flavour === "unsure"
          ? { raw: null, read: "none", seasons: [], holidays: null }
          : {
              raw: "listed",
              read: "read",
              seasons: [{ week: week(s.from, s.to), outside: "shut" }],
              holidays: null,
            },
      access: "public",
      urinalOnly: s.flavour === "urinal",
      free: true,
      price: null,
      stepFree: true,
      baby: false,
      touched: null,
      link: null,
    };
  });

  const network: Network = {
    joints: { x: Int32Array.from(jointX), y: Int32Array.from(jointY) },
    lines: {
      a: Uint32Array.from(la),
      b: Uint32Array.from(lb),
      metres: Float32Array.from(lm),
      kind: Uint8Array.from(lk),
      name: new Uint16Array(la.length),
      first: Uint32Array.from(first),
      x: Int32Array.from(lx),
      y: Int32Array.from(ly),
    },
    toilets,
    joint: Int32Array.from(toiletJoint),
    spur: Float32Array.from(toiletSpec.map((t) => t.spur)),
  };

  const ring = (points: [number, number][]) =>
    Int32Array.from(points.flatMap(([x, y]) => place(x, y)));
  const island: [number, number][] = Array.from({ length: 72 }, (_, k) => {
    const a = (k / 72) * Math.PI * 2;
    return [Math.cos(a) * width * 0.52, Math.sin(a) * height * 0.52];
  });
  const river: [number, number][] = [];
  for (let k = 0; k <= 24; k++) {
    const y = (k / 24) * height - height / 2;
    river.push([riverX(y + height / 2) - width / 2 - gap * 0.55, y]);
  }
  for (let k = 24; k >= 0; k--) {
    const y = (k / 24) * height - height / 2;
    river.push([riverX(y + height / 2) - width / 2 + gap * 0.55, y]);
  }
  const greenRing: [number, number][] = [
    [park.x0 - width / 2, park.y0 - height / 2],
    [park.x1 - width / 2, park.y0 - height / 2],
    [park.x1 - width / 2, park.y1 - height / 2],
    [park.x0 - width / 2, park.y1 - height / 2],
  ];
  const ground: Ground[] = [
    { kind: "land", rings: [ring(island)] },
    { kind: "water", rings: [ring(river)] },
    { kind: "green", rings: [ring(greenRing)] },
  ];
  const label = (
    text: string,
    east: number,
    north: number,
    kind: Label["kind"],
    rank: number,
  ): Label => {
    const [x, y] = place(east, north);
    return { text, x, y, kind, rank };
  };
  const labels: Label[] = [
    label("Marlow", -width * 0.2, height * 0.1, "district", 0),
    label("Eastbank", width * 0.28, -height * 0.05, "district", 1),
    label("Old Quay", -width * 0.05, -height * 0.3, "quarter", 1),
    label("Millgate", width * 0.1, height * 0.28, "quarter", 2),
    label(
      "Hollin Park",
      (park.x0 + park.x1) / 2 - width / 2,
      (park.y0 + park.y1) / 2 - height / 2,
      "park",
      1,
    ),
    label("River Alder", riverX(height * 0.15) - width / 2, -height * 0.35, "water", 0),
    label("Central", -width * 0.02, 0, "station", 1),
  ];

  const streets: Streets = {
    city: "Marlow",
    made: "2026-12-26",
    joints: network.joints,
    lines: network.lines,
    names: [""],
    ground,
    barriers: noBarriers,
    labels,
    spots: [],
    mapped: [],
  };

  const statesAt = (minute: number): State[] =>
    schedules.map((s) => {
      if (s.flavour === "out") return "out";
      if (s.flavour === "unsure") return "unsure";
      return minute >= s.from && minute < s.to ? "open" : "shut";
    });
  return { streets, network, statesAt };
}
