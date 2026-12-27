import {
  LINE_KINDS,
  type CityList,
  type Lines,
  type Network,
  type Streets,
  type Toilet,
} from "../core/types.ts";
import { metresPerUnit, project } from "./geo.ts";
import { Barriers } from "./barriers.ts";

/** A street that ends this close to a road cars only is taken to be on it. */
const TOUCH_METRES = 3;
/** A toilet is joined to a street at most this far away. */
export const SNAP_METRES = 60;
/** An OpenStreetMap toilet this close to one on the city's list is the same toilet. */
export const SAME_METRES = 40;
/** A toilet this close to the end of a street is joined to that end rather than splitting the street. */
const END_METRES = 0.3;
const PATH = LINE_KINDS.indexOf("path");

/** Where a toilet's door sits on the street it is joined to. */
export interface Hit {
  line: number;
  /** Index of the point the segment starts at, into the line's x and y. */
  point: number;
  /** 0 to 1 along that segment. */
  u: number;
  x: number;
  y: number;
  /** Squared distance from the door, in map units. */
  d2: number;
}

/** The city's list first, then the OpenStreetMap toilets that are not on it. */
function mergeToilets(streets: Streets, list: CityList, scale: number): Toilet[] {
  const out = [...list.toilets];
  const own = list.toilets.map((t) => project(t.lon, t.lat));
  const near = SAME_METRES / scale;
  for (const m of streets.mapped) {
    const [x, y] = project(m.lon, m.lat);
    const same = own.some(
      ([ox, oy]) =>
        Math.abs(ox - x) <= near &&
        Math.abs(oy - y) <= near &&
        Math.hypot(ox - x, oy - y) <= near,
    );
    if (!same) out.push(m);
  }
  return out;
}

/** For each toilet, the nearest point on a street within reach, found in one pass over all segments. */
function candidates(
  lines: Lines,
  tx: Int32Array,
  ty: Int32Array,
  reach: number,
): Map<number, Hit[]> {
  const n = tx.length;
  let minx = Infinity;
  let miny = Infinity;
  let maxx = -Infinity;
  let maxy = -Infinity;
  for (let i = 0; i < n; i++) {
    minx = Math.min(minx, tx[i]!);
    maxx = Math.max(maxx, tx[i]!);
    miny = Math.min(miny, ty[i]!);
    maxy = Math.max(maxy, ty[i]!);
  }
  const gw = Math.floor((maxx - minx) / reach) + 1;
  const gh = Math.floor((maxy - miny) / reach) + 1;
  const start = new Int32Array(gw * gh + 1);
  const cellOf = (i: number) =>
    Math.floor((ty[i]! - miny) / reach) * gw + Math.floor((tx[i]! - minx) / reach);
  for (let i = 0; i < n; i++) start[cellOf(i) + 1]!++;
  for (let c = 0; c < gw * gh; c++) start[c + 1]! += start[c]!;
  const fill = start.slice(0, gw * gh);
  const inCell = new Int32Array(n);
  for (let i = 0; i < n; i++) inCell[fill[cellOf(i)]!++] = i;

  const found = new Map<number, Hit[]>();
  const { x, y, first } = lines;
  const r2 = reach * reach;
  for (let l = 0; l < first.length - 1; l++) {
    for (let p = first[l]!; p < first[l + 1]! - 1; p++) {
      const x0 = x[p]!;
      const y0 = y[p]!;
      const x1 = x[p + 1]!;
      const y1 = y[p + 1]!;
      if (Math.max(x0, x1) < minx - reach || Math.min(x0, x1) > maxx + reach) continue;
      if (Math.max(y0, y1) < miny - reach || Math.min(y0, y1) > maxy + reach) continue;
      const cx0 = Math.max(0, Math.floor((Math.min(x0, x1) - reach - minx) / reach));
      const cx1 = Math.min(gw - 1, Math.floor((Math.max(x0, x1) + reach - minx) / reach));
      const cy0 = Math.max(0, Math.floor((Math.min(y0, y1) - reach - miny) / reach));
      const cy1 = Math.min(gh - 1, Math.floor((Math.max(y0, y1) + reach - miny) / reach));
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len2 = dx * dx + dy * dy;
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          const c = cy * gw + cx;
          for (let k = start[c]!; k < start[c + 1]!; k++) {
            const t = inCell[k]!;
            const u =
              len2 === 0
                ? 0
                : Math.max(
                    0,
                    Math.min(1, ((tx[t]! - x0) * dx + (ty[t]! - y0) * dy) / len2),
                  );
            const px = x0 + u * dx;
            const py = y0 + u * dy;
            const d2 = (tx[t]! - px) ** 2 + (ty[t]! - py) ** 2;
            if (d2 > r2) continue;
            let list = found.get(t);
            if (!list) found.set(t, (list = []));
            list.push({ line: l, point: p, u, x: Math.round(px), y: Math.round(py), d2 });
          }
        }
      }
    }
  }
  return found;
}

/**
 * For doors at these places, a way to ask for the nearest street within 60 m that is neither across water nor
 * across a road cars only, and that is a `wanted` one.
 */
export function nearestStreets(
  streets: Streets,
  tx: Int32Array,
  ty: Int32Array,
  scale: number,
): (door: number, wanted?: (hit: Hit) => boolean) => Hit | undefined {
  const barriers = new Barriers(streets.ground, streets.barriers, TOUCH_METRES / scale);
  const hits = candidates(streets.lines, tx, ty, SNAP_METRES / scale);
  for (const list of hits.values()) list.sort((p, q) => p.d2 - q.d2);
  return (door, wanted) =>
    hits
      .get(door)
      ?.find(
        (h) =>
          (!wanted || wanted(h)) &&
          (barriers.empty || !barriers.crosses(tx[door]!, ty[door]!, h.x, h.y)),
      );
}

/** A point where a street is cut: shared by every toilet that lands on it. */
interface Cut {
  line: number;
  point: number;
  u: number;
  x: number;
  y: number;
  joint: number;
}

/**
 * Joins every toilet to the nearest street within 60 m, never across water or a road cars
 * only, and cuts the street there. Joints that already exist keep their numbers; new ones follow them.
 * A toilet that is also on a second street gets a short path from there to the first.
 */
export function buildNetwork(streets: Streets, list: CityList): Network {
  const { lines } = streets;
  const midY =
    streets.joints.y.length > 0 ? streets.joints.y[streets.joints.y.length >> 1]! : 0;
  const scale = metresPerUnit(midY);
  const toilets = mergeToilets(streets, list, scale);
  const n = toilets.length;
  const tx = new Int32Array(n);
  const ty = new Int32Array(n);
  toilets.forEach((t, i) => {
    [tx[i], ty[i]] = project(t.lon, t.lat);
  });

  const nearest = nearestStreets(streets, tx, ty, scale);
  const jointCount = streets.joints.x.length;
  const cutsByLine = new Map<number, Cut[]>();
  const newX: number[] = [];
  const newY: number[] = [];
  const joint = new Int32Array(n).fill(-1);
  const spur = new Float32Array(n);
  const endTol = END_METRES / scale;
  /** The joint at a place on a street: the street's end if it is there, else a cut. */
  const jointAt = (h: Hit): number => {
    const lo = lines.first[h.line]!;
    const hi = lines.first[h.line + 1]! - 1;
    const seg = Math.hypot(
      lines.x[h.point + 1]! - lines.x[h.point]!,
      lines.y[h.point + 1]! - lines.y[h.point]!,
    );
    if (h.point === lo && h.u * seg <= endTol) return lines.a[h.line]!;
    if (h.point === hi - 1 && (1 - h.u) * seg <= endTol) return lines.b[h.line]!;
    let cuts = cutsByLine.get(h.line);
    if (!cuts) cutsByLine.set(h.line, (cuts = []));
    let cut = cuts.find((c) => c.x === h.x && c.y === h.y);
    if (!cut) {
      cut = {
        line: h.line,
        point: h.point,
        u: h.u,
        x: h.x,
        y: h.y,
        joint: jointCount + newX.length,
      };
      newX.push(h.x);
      newY.push(h.y);
      cuts.push(cut);
    }
    return cut.joint;
  };

  const links: Piece[] = [];
  for (let t = 0; t < n; t++) {
    const h = nearest(t);
    if (!h) continue;
    spur[t] = Math.hypot(tx[t]! - h.x, ty[t]! - h.y) * scale;
    joint[t] = jointAt(h);
    const street = toilets[t]!.alsoOn;
    const second =
      street && nearest(t, (o) => streets.names[lines.name[o.line]!] === street);
    if (!second || second.line === h.line) continue;
    links.push({
      a: jointAt(second),
      b: joint[t]!,
      metres: Math.hypot(second.x - h.x, second.y - h.y) * scale,
      kind: PATH,
      name: 0,
      pts: [second.x, second.y, h.x, h.y],
    });
  }

  const joints = {
    x: new Int32Array(jointCount + newX.length),
    y: new Int32Array(jointCount + newX.length),
  };
  joints.x.set(streets.joints.x);
  joints.y.set(streets.joints.y);
  joints.x.set(newX, jointCount);
  joints.y.set(newY, jointCount);
  return { joints, lines: cutLines(lines, cutsByLine, links), toilets, joint, spur };
}

interface Piece {
  a: number;
  b: number;
  metres: number;
  kind: number;
  name: number;
  pts: number[];
}

/** The same streets, each cut line replaced by the pieces between its cuts, and the new paths after them. */
function cutLines(lines: Lines, cutsByLine: Map<number, Cut[]>, links: Piece[]): Lines {
  const pieces = new Map<number, Piece[]>();
  for (const [l, cuts] of cutsByLine) {
    cuts.sort((p, q) => p.point - q.point || p.u - q.u);
    const lo = lines.first[l]!;
    const hi = lines.first[l + 1]!;
    const out: Piece[] = [];
    let from = lines.a[l]!;
    let pts: number[] = [lines.x[lo]!, lines.y[lo]!];
    let next = lo + 1;
    const add = (px: number, py: number) => {
      if (pts[pts.length - 2] !== px || pts[pts.length - 1] !== py) pts.push(px, py);
    };
    const close = (to: number) => {
      out.push({
        a: from,
        b: to,
        metres: 0,
        kind: lines.kind[l]!,
        name: lines.name[l]!,
        pts,
      });
    };
    for (const c of cuts) {
      while (next <= c.point) {
        add(lines.x[next]!, lines.y[next]!);
        next++;
      }
      add(c.x, c.y);
      close(c.joint);
      from = c.joint;
      pts = [c.x, c.y];
    }
    while (next < hi) {
      add(lines.x[next]!, lines.y[next]!);
      next++;
    }
    close(lines.b[l]!);
    const length = (p: number[]) => {
      let s = 0;
      for (let i = 2; i < p.length; i += 2)
        s += Math.hypot(p[i]! - p[i - 2]!, p[i + 1]! - p[i - 1]!);
      return s;
    };
    const total = out.reduce((s, p) => s + length(p.pts), 0);
    for (const p of out) {
      p.metres =
        total > 0
          ? (lines.metres[l]! * length(p.pts)) / total
          : lines.metres[l]! / out.length;
    }
    pieces.set(l, out);
  }

  const count = lines.a.length;
  let lineCount = count + links.length;
  let pointCount = lines.x.length + 2 * links.length;
  for (const [l, out] of pieces) {
    lineCount += out.length - 1;
    pointCount +=
      out.reduce((s, p) => s + p.pts.length / 2, 0) -
      (lines.first[l + 1]! - lines.first[l]!);
  }
  const res: Lines = {
    a: new Uint32Array(lineCount),
    b: new Uint32Array(lineCount),
    metres: new Float32Array(lineCount),
    kind: new Uint8Array(lineCount),
    name: new Uint16Array(lineCount),
    first: new Uint32Array(lineCount + 1),
    x: new Int32Array(pointCount),
    y: new Int32Array(pointCount),
  };
  let at = 0;
  let pt = 0;
  const put = (a: number, b: number, metres: number, kind: number, name: number) => {
    res.a[at] = a;
    res.b[at] = b;
    res.metres[at] = metres;
    res.kind[at] = kind;
    res.name[at] = name;
    res.first[at] = pt;
    at++;
  };
  const piece = (p: Piece) => {
    put(p.a, p.b, p.metres, p.kind, p.name);
    for (let i = 0; i < p.pts.length; i += 2) {
      res.x[pt] = p.pts[i]!;
      res.y[pt++] = p.pts[i + 1]!;
    }
  };
  for (let l = 0; l < count; l++) {
    const out = pieces.get(l);
    if (!out) {
      put(lines.a[l]!, lines.b[l]!, lines.metres[l]!, lines.kind[l]!, lines.name[l]!);
      for (let p = lines.first[l]!; p < lines.first[l + 1]!; p++) {
        res.x[pt] = lines.x[p]!;
        res.y[pt++] = lines.y[p]!;
      }
      continue;
    }
    out.forEach(piece);
  }
  links.forEach(piece);
  res.first[lineCount] = pt;
  return res;
}
