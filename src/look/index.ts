import { blend, type MapTheme } from "../map/theme.ts";
import { orbit, plan } from "./mapThemes.ts";
import { DAY, NIGHT, RADIUS, SPACE, TYPE, type Palette } from "./tokens.ts";

export { DAY, NIGHT, RADIUS, SPACE, TYPE, type Palette } from "./tokens.ts";
export { orbit, plan } from "./mapThemes.ts";

const toVariables = (p: Palette) =>
  Object.entries(p)
    .map(([name, value]) => `--${name}:${value}`)
    .join(";");

/** The page's variables. `data-night="1"` on the root, or on any element, switches the palette. */
export function cssText(): string {
  const space = SPACE.map((px, i) => `--s${i}:${px}px`).join(";");
  return [
    `:root{${toVariables(DAY)};${space};--radius:${RADIUS}px;`,
    `--font:"${TYPE.family}",${TYPE.fallback};--w-text:${TYPE.weight.text};--w-strong:${TYPE.weight.strong};`,
    `--t-small:${TYPE.size.small}px;--t-text:${TYPE.size.text}px;--t-lead:${TYPE.size.lead}px;--t-figure:${TYPE.size.figure}px}`,
    `[data-night="0"]{${toVariables(DAY)}}`,
    `[data-night="1"]{${toVariables(NIGHT)}}`,
  ].join("");
}

const STEPS = 24;

/** The map's theme for a darkness between 0 and 1, in steps fine enough to look smooth. */
export function themeAt(dark: number): MapTheme {
  return blend(plan, orbit, Math.round(dark * STEPS) / STEPS);
}
