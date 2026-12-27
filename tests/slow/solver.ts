/**
 * A slow second solver, written from the brief and sharing nothing with src/. It works in
 * metres on floats, tries every street for every toilet, and measures covered street by
 * walking along each line in small steps.
 */
import type { Hours, Season, State, Toilet } from "../../src/core/types.ts";
import fixtures from "../fixtures/holidays.json";
import type { Town } from "../town.ts";

type Fixtures = Record<string, { dates: object }>;
const datesOf = (key: string) =>
  new Set(Object.keys((fixtures as unknown as Fixtures)[key]!.dates));
const frenchHolidays = datesOf("france");
export const usHolidays = datesOf("us-federal");

const days = (iso: string) => Date.parse(iso + "T00:00:00Z") / 86400000;
const plusDays = (iso: string, n: number) =>
  new Date((days(iso) + n) * 86400000).toISOString().slice(0, 10);
/** Monday is 0. */
const dow = (iso: string) => (new Date(iso + "T00:00:00Z").getUTCDay() + 6) % 7;

function seasonFor(h: Hours, iso: string): Season | undefined {
  const code = Number(iso.slice(5, 7)) * 100 + Number(iso.slice(8, 10));
  return h.seasons.find((s) => {
    const from = s.from ? Number(s.from.replace("-", "")) : 101;
    const to = s.to ? Number(s.to.replace("-", "")) : 1231;
    return from <= to ? from <= code && code <= to : code >= from || code <= to;
  });
}

/** Whether the season's own week says open at this weekday and minute, nights from the day before included. */
function weekOpen(s: Season, wd: number, minute: number): boolean {
  if (s.week[wd]!.some(([f, t]) => f <= minute && minute < t)) return true;
  return s.week[(wd + 6) % 7]!.some(([f, t]) => f <= minute + 1440 && minute + 1440 < t);
}

function aroundTheClock(s: Season): boolean {
  for (let wd = 0; wd < 7; wd++)
    for (let m = 0; m < 1440; m++) if (!weekOpen(s, wd, m)) return false;
  return true;
}

export function listedState(
  t: Toilet,
  date: string,
  minute: number,
  fetched: string,
  holidays: Set<string> = frenchHolidays,
): State {
  if (days(date) - days(fetched) > 365) return "unsure";
  if (!t.working) return "out";
  if (t.from === "osm") return "unsure";
  if (t.access !== "public" || t.hours.read !== "read") return "unsure";
  const h = t.hours;
  const today = seasonFor(h, date);
  if (holidays.has(date) && h.holidays !== "same") {
    if (h.holidays === "shut") return "shut";
    if (!today || !aroundTheClock(today)) return "unsure";
  }
  let result: State;
  const yesterday = seasonFor(h, plusDays(date, -1));
  const wd = dow(date);
  if (
    yesterday?.week[(wd + 6) % 7]!.some(
      ([f, to]) => f <= minute + 1440 && minute + 1440 < to,
    )
  )
    result = "open";
  else if (!today) result = "shut";
  else if (today.week[wd]!.some(([f, to]) => f <= minute && minute < to)) result = "open";
  else result = today.outside === "unsure" ? "unsure" : "shut";
  return result === "open" && (t.urinalOnly || t.check?.verdict === "contradicted")
    ? "unsure"
    : result;
}

// ---- geometry, in metres ----

export interface Answer {
  ids: string[];
  states: State[];
  count: { open: number; unsure: number; shut: number; out: number };
  /** Per original joint, metres to the nearest lit toilet and those lost to its closing time, Infinity if none. */
  open: number[];
  unsure: number[];
  metres: { open: number; unsure: number; all: number };
  joined: boolean[];
  spurs: number[];
  /** A door that sits just on an edge, of water or of the 30 cm rule: which side depends on a rounding. */
  ambiguous: boolean;
}

export function solve(town: Town): Answer {
  const { streets: s, list } = town;
  const unit = town.scale;
  // Positions of the street points in metres, in the same frame as the toilets.
  const pos = (x: number, y: number): [number, number] => [x * unit, y * unit];
  const toiletPos = (t: Toilet): [number, number] => {
    // lon/lat back to map units, the long way
    const x = ((t.lon + 180) / 360) * 2 ** 30;
    const sinLat = Math.sin((t.lat * Math.PI) / 180);
    const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * 2 ** 30;
    return pos(x, y);
  };

  const all: Toilet[] = [...list.toilets];
  for (const m of s.mapped) {
    const [mx, my] = toiletPos(m);
    if (
      !list.toilets.some(
        (t) => Math.hypot(toiletPos(t)[0] - mx, toiletPos(t)[1] - my) <= 40,
      )
    )
      all.push(m);
  }

  const L = s.lines;
  const lineCount = L.a.length;
  const geometry = (l: number) => {
    const pts: [number, number][] = [];
    for (let p = L.first[l]!; p < L.first[l + 1]!; p++) pts.push(pos(L.x[p]!, L.y[p]!));
    return pts;
  };
  const lines = Array.from({ length: lineCount }, (_, l) => {
    const pts = geometry(l);
    let total = 0;
    for (let k = 1; k < pts.length; k++)
      total += Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]);
    return {
      pts,
      total,
      metres: L.metres[l]!,
      a: L.a[l]!,
      b: L.b[l]!,
      steps: L.kind[l] === 3,
      name: s.names[L.name[l]!] ?? "",
      /** The street this was before anything was cut, or -1 for a path between two streets. */
      was: l,
    };
  });
  const waterEdges: [number, number, number, number][] = [];
  for (const g of s.ground) {
    if (g.kind !== "water") continue;
    for (const ring of g.rings) {
      for (let i = 0; i < ring.length / 2; i++) {
        const j = (i + 1) % (ring.length / 2);
        const [x0, y0] = pos(ring[2 * i]!, ring[2 * i + 1]!);
        const [x1, y1] = pos(ring[2 * j]!, ring[2 * j + 1]!);
        waterEdges.push([x0, y0, x1, y1]);
      }
    }
  }
  const roadEdges: [number, number, number, number][] = [];
  for (let l = 0; l < s.barriers.first.length - 1; l++)
    for (let k = s.barriers.first[l]!; k < s.barriers.first[l + 1]! - 1; k++) {
      const [x0, y0] = pos(s.barriers.x[k]!, s.barriers.y[k]!);
      const [x1, y1] = pos(s.barriers.x[k + 1]!, s.barriers.y[k + 1]!);
      roadEdges.push([x0, y0, x1, y1]);
    }
  /** Whether a street that ends at the point is on a road cars only, or the walk to it crosses one. */
  const blockedByRoad = (ax: number, ay: number, bx: number, by: number) =>
    roadEdges.some(([x0, y0, x1, y1]) => {
      const len2 = (x1 - x0) ** 2 + (y1 - y0) ** 2;
      const u =
        len2 === 0
          ? 0
          : Math.max(
              0,
              Math.min(1, ((bx - x0) * (x1 - x0) + (by - y0) * (y1 - y0)) / len2),
            );
      if (Math.hypot(bx - x0 - u * (x1 - x0), by - y0 - u * (y1 - y0)) <= 3) return true;
      return segmentsCross(ax, ay, bx, by, x0, y0, x1, y1);
    });
  const crossesWater = (ax: number, ay: number, bx: number, by: number) =>
    waterEdges.some(([cx, cy, dx, dy]) => segmentsCross(ax, ay, bx, by, cx, cy, dx, dy));

  const onWaterEdge = (px: number, py: number) =>
    waterEdges.some(([x0, y0, x1, y1]) => {
      const len2 = (x1 - x0) ** 2 + (y1 - y0) ** 2;
      const u = Math.max(
        0,
        Math.min(1, ((px - x0) * (x1 - x0) + (py - y0) * (y1 - y0)) / len2),
      );
      return Math.hypot(px - x0 - u * (x1 - x0), py - y0 - u * (y1 - y0)) < 0.15;
    });

  interface Door {
    line: number;
    /** Metres along the street from its first joint. */
    along: number;
    spur: number;
  }
  interface Place extends Door {
    /** The street's point before it. */
    k: number;
    px: number;
    py: number;
  }
  let ambiguous = false;
  /** Every place on a street within 60 m of the toilet that it can be joined to, nearest first. */
  const placesFor = (t: Toilet): Place[] => {
    const [tx, ty] = toiletPos(t);
    const options: Place[] = [];
    lines.forEach((ln, l) => {
      if (ln.was < 0) return;
      let walked = 0;
      for (let k = 1; k < ln.pts.length; k++) {
        const [x0, y0] = ln.pts[k - 1]!;
        const [x1, y1] = ln.pts[k]!;
        const seg = Math.hypot(x1 - x0, y1 - y0);
        const u =
          seg === 0
            ? 0
            : Math.max(
                0,
                Math.min(
                  1,
                  ((tx - x0) * (x1 - x0) + (ty - y0) * (y1 - y0)) / (seg * seg),
                ),
              );
        const px = x0 + u * (x1 - x0);
        const py = y0 + u * (y1 - y0);
        options.push({
          line: l,
          along: ((walked + u * seg) / (ln.total || 1)) * ln.metres,
          spur: Math.hypot(tx - px, ty - py),
          k,
          px,
          py,
        });
        walked += seg;
      }
    });
    options.sort((p, q) => p.spur - q.spur);
    return options.filter((o) => {
      if (o.spur > 60) return false;
      if (onWaterEdge(o.px, o.py)) ambiguous = true;
      return !crossesWater(tx, ty, o.px, o.py) && !blockedByRoad(tx, ty, o.px, o.py);
    });
  };

  // A toilet that is also on a second street: cut both streets there and lay a path between the cuts.
  let nJoints = s.joints.x.length;
  const cutAt = (p: Place): number => {
    const ln = lines[p.line]!;
    if (p.along <= 0.3) return ln.a;
    if (ln.metres - p.along <= 0.3) return ln.b;
    const here: [number, number] = [p.px, p.py];
    const share = p.along / ln.metres;
    const joint = nJoints++;
    lines.push({
      ...ln,
      pts: [here, ...ln.pts.slice(p.k)],
      total: ln.total * (1 - share),
      metres: ln.metres - p.along,
      a: joint,
    });
    lines[p.line] = {
      ...ln,
      pts: [...ln.pts.slice(0, p.k), here],
      total: ln.total * share,
      metres: p.along,
      b: joint,
    };
    return joint;
  };
  for (const t of all) {
    if (!t.alsoOn) continue;
    const second = placesFor(t).find((p) => lines[p.line]!.name === t.alsoOn);
    if (!second || lines[second.line]!.was === lines[placesFor(t)[0]!.line]!.was)
      continue;
    const from = cutAt(second);
    const first = placesFor(t)[0]!;
    const metres = Math.hypot(second.px - first.px, second.py - first.py);
    lines.push({
      pts: [
        [second.px, second.py],
        [first.px, first.py],
      ],
      total: metres,
      metres,
      a: from,
      b: cutAt(first),
      steps: false,
      name: "",
      was: -1,
    });
  }
  const doors: (Door | null)[] = all.map((t) => placesFor(t)[0] ?? null);

  const states = all.map((t) =>
    listedState(
      t,
      town.date,
      town.minute,
      list.list.fetched,
      town.holidays ?? frenchHolidays,
    ),
  );
  const { need } = town;
  const limit = need.minutes * 60 * need.pace;
  const view = (t: Toilet, st: State): State | null => {
    if (t.urinalOnly) return null;
    let v = st;
    for (const [wanted, has] of [
      [need.stepFree, t.stepFree],
      [need.free, t.free],
      [need.baby, t.baby],
    ] as const) {
      if (!wanted) continue;
      if (has === false) return null;
      if (has === null && v === "open") v = "unsure";
    }
    return v;
  };
  const views = all.map((t, i) => view(t, states[i]!));

  /** What the list says about toilet i this many minutes from now, minute by minute. */
  const viewIn = (i: number, k: number): State | null => {
    const minute = town.minute + k;
    const date = minute < 1440 ? town.date : plusDays(town.date, 1);
    return view(
      all[i]!,
      listedState(
        all[i]!,
        date,
        minute % 1440,
        list.list.fetched,
        town.holidays ?? frenchHolidays,
      ),
    );
  };
  /** The first minute from now, up to the longest walk, at which toilet i is none of these. */
  const ends = (i: number, good: State[]): number => {
    for (let k = 0; k < need.minutes; k++) {
      const v = viewIn(i, k);
      if (v === null || !good.includes(v)) return k;
    }
    return need.minutes;
  };
  /**
   * How many metres of the walk are lost because toilet i stops being of this kind before
   * the longest walk is over, or null when it does not count as this kind.
   */
  const lost = (i: number, kind: "open" | "unsure"): number | null => {
    const open = ends(i, ["open"]);
    const minutes = kind === "open" ? open : ends(i, ["open", "unsure"]);
    if (minutes === 0 || (kind === "unsure" && minutes === open)) return null;
    return limit - minutes * 60 * need.pace;
  };
  const count = { open: 0, unsure: 0, shut: 0, out: 0 };
  for (const v of views) if (v) count[v]++;

  const walkable = (l: number) => !(need.stepFree && lines[l]!.steps);
  // A door just about 30 cm from the end of a flight of steps: whether it stands at the end depends on a rounding.
  for (const door of doors) {
    if (!door || walkable(door.line)) continue;
    const { metres } = lines[door.line]!;
    if ([door.along, metres - door.along].some((d) => Math.abs(d - 0.3) < 0.05))
      ambiguous = true;
  }
  /** Distance from the nearest toilet of one kind to every joint: repeated relaxation, no cleverness. */
  const distances = (kind: "open" | "unsure"): number[] => {
    const d = new Array<number>(nJoints).fill(Infinity);
    all.forEach((_, i) => {
      const door = doors[i];
      const less = lost(i, kind);
      if (!door || less === null) return;
      const ln = lines[door.line]!;
      // A door within 30 cm of a street's end stands at that joint, whatever the street is.
      const atA = door.along <= 0.3;
      const atB = ln.metres - door.along <= 0.3;
      if (!atA && !atB && !walkable(door.line)) return;
      if (!atB) d[ln.a] = Math.min(d[ln.a]!, less + door.spur + door.along);
      if (!atA) d[ln.b] = Math.min(d[ln.b]!, less + door.spur + (ln.metres - door.along));
    });
    for (let round = 0; round < nJoints + 1; round++) {
      let changed = false;
      lines.forEach((ln, l) => {
        if (!walkable(l)) return;
        for (const [from, to] of [
          [ln.a, ln.b],
          [ln.b, ln.a],
        ] as const) {
          if (d[from]! + ln.metres < d[to]!) {
            d[to] = d[from]! + ln.metres;
            changed = true;
          }
        }
      });
      if (!changed) break;
    }
    return d;
  };
  const openD = distances("open");
  const unsureD = distances("unsure");

  const covered = (kinds: ("open" | "unsure")[]): number => {
    let sum = 0;
    lines.forEach((ln, l) => {
      if (!walkable(l)) return;
      const steps = Math.max(1, Math.ceil(ln.metres / 0.05));
      const doorsHere = all.flatMap((_, i) => {
        const door = doors[i];
        if (!door || door.line !== l) return [];
        return kinds.flatMap((kind) => {
          const less = lost(i, kind);
          return less === null ? [] : [{ door, less }];
        });
      });
      let hit = 0;
      for (let k = 0; k < steps; k++) {
        const at = ((k + 0.5) / steps) * ln.metres;
        let best = Infinity;
        for (const d of kinds.map((x) => (x === "open" ? openD : unsureD))) {
          best = Math.min(best, d[ln.a]! + at, d[ln.b]! + (ln.metres - at));
        }
        for (const { door, less } of doorsHere)
          best = Math.min(best, less + door.spur + Math.abs(at - door.along));
        if (best <= limit) hit++;
      }
      sum += (hit / steps) * ln.metres;
    });
    return sum;
  };
  const byOpen = covered(["open"]);
  const byEither = covered(["open", "unsure"]);
  return {
    ids: all.map((t) => t.id),
    states,
    count,
    open: openD,
    unsure: unsureD,
    metres: {
      open: byOpen,
      unsure: byEither - byOpen,
      all: lines.reduce((a, l) => a + l.metres, 0),
    },
    joined: doors.map((d) => d !== null),
    spurs: doors.map((d) => d?.spur ?? -1),
    ambiguous,
  };
}

/** Whether a to b properly crosses c to d: solve a + t (b - a) = c + u (d - c). */
function segmentsCross(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
): boolean {
  const r1 = bx - ax;
  const r2 = by - ay;
  const q1 = dx - cx;
  const q2 = dy - cy;
  const det = r1 * q2 - r2 * q1;
  if (det === 0) return false;
  const t = ((cx - ax) * q2 - (cy - ay) * q1) / det;
  const u = ((cx - ax) * r2 - (cy - ay) * r1) / det;
  return t > 0 && t < 1 && u > 0 && u < 1;
}
