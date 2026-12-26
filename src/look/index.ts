import { blend, type MapTheme } from "../map/theme.ts";
import { orbit, plan } from "./mapThemes.ts";
import { DAY, NIGHT, RADIUS, SPACE, TYPE, type Palette } from "./tokens.ts";

export { DAY, NIGHT, RADIUS, SPACE, TYPE, type Palette } from "./tokens.ts";
export { orbit, plan } from "./mapThemes.ts";

/** Type is in rem, so that the browser's text size setting moves it. */
const rem = (px: number) => `${px / 16}rem`;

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
    `--t-small:${rem(TYPE.size.small)};--t-text:${rem(TYPE.size.text)};--t-lead:${rem(TYPE.size.lead)};--t-figure:${rem(TYPE.size.figure)}}`,
    `[data-night="0"]{${toVariables(DAY)}}`,
    `[data-night="1"]{${toVariables(NIGHT)}}`,
  ].join("");
}

const STEPS = 24;

/** The map's theme for a darkness between 0 and 1, in steps fine enough to look smooth. */
export function themeAt(dark: number): MapTheme {
  return blend(plan, orbit, Math.round(dark * STEPS) / STEPS);
}
