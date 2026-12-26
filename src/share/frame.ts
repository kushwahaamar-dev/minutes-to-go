import { FAR, WORLD, type Lines, type Network, type Reach } from "../core/types.ts";
import { MAX_DM } from "../engine/tables.ts";
import { fitView, mercatorX, mercatorY, type Bounds, type View } from "../map/view.ts";

/** The kind of a line that is steps (`LINE_KINDS`). */
const STEPS = 3;

/** How far, in shares of the street length, the lit share of a picture may be from the city's. */
export const TOLERANCE = 0.02;

type Net = {
  joints: Network["joints"];
  lines: Pick<Lines, "a" | "b" | "metres" | "kind">;
};

/**
 * Street length within reach of an open toilet, and all street length, inside a box (or the
 * whole city). Counted the way the engine counts `Reach.metres`; a line belongs to the box
 * when its middle does.
 */
export function litIn(
  net: Net,
  open: Uint16Array,
  limit: number,
  stepFree: boolean,
  box?: Bounds,
): { lit: number; all: number } {
  const { a, b, metres, kind } = net.lines;
  const { x, y } = net.joints;
  let lit = 0;
  let all = 0;
  for (let i = 0; i < a.length; i++) {
    const ja = a[i]!;
    const jb = b[i]!;
    if (box) {
      const mx = (x[ja]! + x[jb]!) / 2;
      const my = (y[ja]! + y[jb]!) / 2;
      if (mx < box.x0 || mx > box.x1 || my < box.y0 || my > box.y1) continue;
    }
    all += metres[i]!;
    if (stepFree && kind[i] === STEPS) continue;
    const oa = open[ja]! >= FAR ? 0 : Math.max(0, limit - open[ja]!);
    const ob = open[jb]! >= FAR ? 0 : Math.max(0, limit - open[jb]!);
    lit += Math.min(metres[i]!, (oa + ob) / 10);
  }
  return { lit, all };
}

export interface FrameInput {
  net: Net;
  /** `Reach.open`: decimetres to the nearest open toilet, for each joint. */
  open: Uint16Array;
  /** The walk, in decimetres. */
  limit: number;
  stepFree: boolean;
  /** The place the city is looked at from, in world units. */
  centre: { x: number; y: number };
  /** Width over height of the picture. */
  aspect: number;
  /** World units in one metre at this city. */
  unitsPerMetre: number;
  /** The shorter side of the smallest frame, in metres. */
  least: number;
}

export interface Frame {
  bounds: Bounds;
  /** The lit share inside the frame, and in the whole city. */
  share: number;
  city: number;
}

const STEP = 1.12;

/**
 * The frame for a picture that states the city's figure. The smallest square-ish frame round
 * the centre whose lit share is within `TOLERANCE` of the city's, so that the picture shows
 * what the number says. If no frame short of the whole city does, it is the whole city.
 */
export function shareFrame(p: FrameInput): Frame {
  const city = litIn(p.net, p.open, p.limit, p.stepFree);
  const figure = city.all ? city.lit / city.all : 0;
  const { x, y } = p.net.joints;
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < x.length; i++) {
    x0 = Math.min(x0, x[i]!);
    x1 = Math.max(x1, x[i]!);
    y0 = Math.min(y0, y[i]!);
    y1 = Math.max(y1, y[i]!);
  }
  const whole = fitAspect({ x0, y0, x1, y1 }, p.aspect);
  const share = (box: Bounds) => {
    const t = litIn(p.net, p.open, p.limit, p.stepFree, box);
    return t.all ? t.lit / t.all : 0;
  };
  const longest = Math.max(whole.x1 - whole.x0, whole.y1 - whole.y0);
  for (let metres = p.least; metres * p.unitsPerMetre < longest; metres *= STEP) {
    const half = (metres * p.unitsPerMetre) / 2;
    const box = {
      x0: p.centre.x - half * Math.max(1, p.aspect),
      x1: p.centre.x + half * Math.max(1, p.aspect),
      y0: p.centre.y - half / Math.min(1, p.aspect),
      y1: p.centre.y + half / Math.min(1, p.aspect),
    };
    const here = share(box);
    if (Math.abs(here - figure) <= TOLERANCE)
      return { bounds: box, share: here, city: figure };
  }
  return { bounds: whole, share: figure, city: figure };
}

/** The smallest box with this width over height that holds the given one, round the same middle. */
function fitAspect(b: Bounds, aspect: number): Bounds {
  const w = b.x1 - b.x0;
  const h = b.y1 - b.y0;
  const [nw, nh] = w / h < aspect ? [h * aspect, h] : [w, w / aspect];
  const cx = (b.x0 + b.x1) / 2;
  const cy = (b.y0 + b.y1) / 2;
  return { x0: cx - nw / 2, x1: cx + nw / 2, y0: cy - nh / 2, y1: cy + nh / 2 };
}

/** The smallest frame of a picture, in metres on the shorter side: the first view of a city. */
const LEAST = 6000;
/** Pixels of paper round the streets. */
const PAD = 24;

export interface Shown {
  network: Network;
  reach: Reach;
  minutes: number;
  pace: number;
  stepFree: boolean;
  /** Where the first view of the city opens. */
  heart: { lon: number; lat: number };
}

/** The view for a picture of this size, framed so that its lit share says what the city's figure says. */
export function shareView(c: Shown, width: number, height: number): View {
  const unitsPerMetre = WORLD / (40075016.686 * Math.cos((c.heart.lat * Math.PI) / 180));
  const { bounds } = shareFrame({
    net: c.network,
    open: c.reach.open,
    limit: Math.min(MAX_DM, Math.round(c.minutes * 60 * c.pace * 10)),
    stepFree: c.stepFree,
    centre: { x: mercatorX(c.heart.lon) * WORLD, y: mercatorY(c.heart.lat) * WORLD },
    aspect: width / height,
    unitsPerMetre,
    least: LEAST,
  });
  return fitView(bounds, width, height, PAD);
}
