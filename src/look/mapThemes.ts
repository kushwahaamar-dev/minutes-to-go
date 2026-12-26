import type { MapTheme } from "../map/theme.ts";
import { day, dusk } from "../map/themes.ts";
import { DAY, NIGHT, TYPE, type Palette } from "./tokens.ts";

const font = `${TYPE.family}, ${TYPE.fallback}`;

const marks = (base: MapTheme, k: Palette) => ({
  ...base.marks,
  open: { fill: k.lit, edge: k.ground, ink: k.ground },
  unsure: { fill: k.ground, edge: k.unsure, ink: k.unsure },
  shut: { fill: k.rule, edge: k.mute, ink: k.mute },
  out: { fill: k.ground, edge: k.mute, ink: k.mute },
  corner: { fill: k.accent, edge: k.ground, ink: k.onAccent },
  way: { color: k.accent, casing: k.ground, widthPx: 4 },
});

const labels = (base: MapTheme, k: Palette, water: string, green: string) => ({
  ...base.labels,
  font,
  haloPx: 2,
  sizes: { district: 11.5, quarter: 10.5, park: 11, water: 11, station: 10.5 },
  color: k.mute,
  halo: k.ground,
  water,
  green,
});

/** By day the city is a printed plan: ink on paper, the streets you can be in are black. */
export const plan: MapTheme = {
  ...day,
  name: "plan",
  ground: { sea: DAY.sea, land: DAY.ground, water: DAY.water, green: DAY.green },
  quiet: { ...day.quiet, color: DAY.quiet },
  unsure: { ...day.unsure, color: DAY.unsure },
  lit: {
    ...day.lit,
    color: DAY.lit,
    casing: DAY.ground,
    floorPx: 0.8,
    thinFade: 0.45,
    boost: 4,
  },
  glow: { color: DAY.glow, alpha: 0, radiusPx: 0 },
  marks: marks(day, DAY),
  labels: labels(day, DAY, "#4d6f86", "#597b52"),
};

/** After sunset the same streets give light, and a toilet is a lit window. */
export const orbit: MapTheme = {
  ...dusk,
  name: "orbit",
  ground: { sea: NIGHT.sea, land: NIGHT.ground, water: NIGHT.water, green: NIGHT.green },
  quiet: { ...dusk.quiet, color: NIGHT.quiet },
  unsure: { ...dusk.unsure, color: NIGHT.unsure },
  lit: { ...dusk.lit, color: NIGHT.lit, casing: NIGHT.ground },
  glow: { color: NIGHT.glow, alpha: 0.5, radiusPx: day.glow.radiusPx },
  marks: marks(dusk, NIGHT),
  labels: labels(dusk, NIGHT, "#6591b0", "#78ad98"),
};
