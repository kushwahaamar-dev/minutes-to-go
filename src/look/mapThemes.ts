import type { MapTheme } from "../map/theme.ts";
import { day } from "../map/themes.ts";
import { DAY, NIGHT, TYPE, type Palette } from "./tokens.ts";

const font = `"${TYPE.plain.family}", ${TYPE.plain.fallback}`;

/** The same drawing on either paper. */
const print = (name: string, k: Palette, water: string, green: string): MapTheme => ({
  ...day,
  name,
  ground: { sea: k.sea, land: k.ground, water: k.water, green: k.green },
  quiet: { ...day.quiet, color: k.quiet },
  unsure: { ...day.unsure, color: k.unsure },
  lit: {
    ...day.lit,
    color: k.lit,
    casing: k.ground,
    floorPx: 0.8,
    thinFade: 0.45,
    boost: 4,
  },
  glow: { color: k.glow, alpha: 0.12, radiusPx: day.glow.radiusPx },
  marks: {
    ...day.marks,
    open: { fill: k.window, edge: k.ink, ink: k.ink },
    unsure: { fill: k.ground, edge: k.unsure, ink: k.unsure },
    shut: { fill: k.mute, edge: k.ink, ink: k.ground },
    out: { fill: k.ground, edge: k.mute, ink: k.mute },
    corner: { fill: k.accent, edge: k.window, ink: k.onAccent },
    way: { color: k.accent, casing: k.window, widthPx: 4 },
  },
  labels: {
    ...day.labels,
    font,
    haloPx: 2,
    sizes: { district: 12.5, quarter: 11.5, park: 11.5, water: 11.5, station: 11.5 },
    color: k.mute,
    halo: k.ground,
    water,
    green,
  },
});

export const whitePaper = print("white paper", DAY, "#3f6277", "#4c6b45");
export const bluePaper = print("blue paper", NIGHT, "#24485e", "#2f4d3a");
