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
  dash: [number, number, number, number];
  outline: [number, number, number];
  range: number;
  colours: { sea: Rgb; land: Rgb; water: Rgb; green: Rgb };
  quiet: Rgb;
  unsure: Rgb;
  lit: Rgb;
  casing: Rgb;
  glow: Rgb;
  /** Glow strength and casing width. */
  composite: [number, number];
  /** Glow radius in device pixels. */
  glowRadius: number;
}

export function lookAt(theme: MapTheme, zoom: number, dpr: number): Look {
  const { quiet, unsure, lit, glow, ground } = theme;
  const widths = new Float32Array(LINE_KINDS.length);
  LINE_KINDS.forEach((kind, i) => (widths[i] = widthAt(theme.widths[kind], zoom) * dpr));
  const radius = glow.radiusPx * dpr;
  return {
    widths,
    scale: [quiet.scale, unsure.scale, lit.scale],
    floor: [quiet.floorPx * dpr, unsure.floorPx * dpr, lit.floorPx * dpr],
    fade: [quiet.thinFade, unsure.thinFade, lit.thinFade],
    boost: [quiet.boost, unsure.boost, lit.boost],
    dash: [
      unsure.dashPx * dpr,
      unsure.gapPx * dpr,
      unsure.outlinePx * dpr,
      unsure.hatchPx * dpr,
    ],
    outline: [
      unsure.hatchWidthPx * dpr,
      unsure.outlineFromPx * dpr,
      unsure.outlineToPx * dpr,
    ],
    range: lit.casingPx * dpr + 2,
    colours: {
      sea: parseColour(ground.sea),
      land: parseColour(ground.land),
      water: parseColour(ground.water),
      green: parseColour(ground.green),
    },
    quiet: parseColour(quiet.color),
    unsure: parseColour(unsure.color),
    lit: parseColour(lit.color),
    casing: parseColour(lit.casing),
    glow: parseColour(glow.color),
    composite: [glow.alpha, lit.casingPx * dpr],
    glowRadius: radius,
  };
}
