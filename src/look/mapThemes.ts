import type { MapTheme } from "../map/theme.ts";
import { day } from "../map/themes.ts";
import { DAY, NIGHT, TYPE, type Palette } from "./tokens.ts";

const font = `"${TYPE.plain.family}", ${TYPE.plain.fallback}`;

/** The same drawing on either paper. */
const print = (name: string, k: Palette): MapTheme => ({
  ...day,
  name,
  ground: { sea: k.sea, land: k.ground, water: k.water, green: k.green },
  quiet: { ...day.quiet, color: k.quiet },
  unsure: { ...day.unsure, color: k.unsure },
  lit: { ...day.lit, color: k.lit },
  tone: { ...day.tone, color: k.glow },
  marks: {
    ...day.marks,
    open: { fill: k.window, edge: k.ink, ink: k.ink },
    unsure: { fill: k.ground, edge: k.ink, ink: k.ink },
    shut: { fill: k.ink, edge: k.ink, ink: k.ground },
    out: { fill: k.ink, edge: k.ink, ink: k.ground },
    corner: { fill: k.accent, edge: k.window, ink: k.onAccent },
    way: { color: k.accent, casing: k.window, widthPx: 4 },
  },
  labels: { ...day.labels, font, color: k.ink, halo: k.ground },
});

export const whitePaper = print("white paper", DAY);
export const bluePaper = print("blue paper", NIGHT);
