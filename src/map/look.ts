import { LINE_KINDS } from "../core/types.ts";
import { parseColour, widthAt, type MapTheme } from "./theme.ts";

type Rgb = [number, number, number];

/** A theme at one zoom, as numbers the card can take. Lengths are in device pixels. */
export interface Look {
  widths: Float32Array;
  scale: [number, number, number];
  floor: [number, number, number];
  fade: [number, number, number];
  boost: [number, number, number];
  /** Per kind of line: 0 when it is left out at this zoom, 1 when it is drawn in full. */
  reveal: Float32Array;
  /** The widest a broken line gets. */
  cap: number;
  /** Dash and period of the broken line, in ground metres. */
  dash: [number, number];
  /** How far the tone reaches past a street, and how strong it is. */
  tone: [number, number];
  colours: { sea: Rgb; land: Rgb; water: Rgb; green: Rgb };
  quiet: Rgb;
  unsure: Rgb;
  lit: Rgb;
  toneColour: Rgb;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The pattern lies on the street, measured in metres, so that it does not move while the map
 * does. Its length follows the zoom in steps of two, so that it stays near its size on screen.
 * `ppm` is CSS pixels per ground metre.
 */
export function dashMetres(theme: MapTheme, ppm: number): [number, number] {
  const { dashPx, gapPx } = theme.unsure;
  const period = 2 ** Math.round(Math.log2((dashPx + gapPx) / ppm));
  return [(period * dashPx) / (dashPx + gapPx), period];
}

/** `ppm` is device pixels per ground metre. */
export function lookAt(theme: MapTheme, zoom: number, dpr: number, ppm: number): Look {
  const { quiet, unsure, lit, tone, ground } = theme;
  const widths = new Float32Array(LINE_KINDS.length);
  LINE_KINDS.forEach((kind, i) => (widths[i] = widthAt(theme.widths[kind], zoom) * dpr));
  const reveal = new Float32Array(LINE_KINDS.length);
  LINE_KINDS.forEach(
    (kind, i) => (reveal[i] = smooth(theme.reveal[kind], theme.reveal[kind] + 1.5, zoom)),
  );
  const strength = 1 - smooth(tone.fromZoom, tone.toZoom, zoom);
  return {
    widths,
    scale: [quiet.scale, unsure.scale, lit.scale],
    floor: [quiet.floorPx * dpr, unsure.floorPx * dpr, lit.floorPx * dpr],
    fade: [quiet.thinFade, unsure.thinFade, lit.thinFade],
    boost: [quiet.boost, unsure.boost, lit.boost],
    reveal,
    cap: unsure.maxPx * dpr,
    dash: dashMetres(theme, ppm / dpr),
    tone: [strength > 0.001 ? tone.px * dpr : 0, tone.alpha * strength],
    colours: {
      sea: parseColour(ground.sea),
      land: parseColour(ground.land),
      water: parseColour(ground.water),
      green: parseColour(ground.green),
    },
    quiet: parseColour(quiet.color),
    unsure: parseColour(unsure.color),
    lit: parseColour(lit.color),
    toneColour: parseColour(tone.color),
  };
}
