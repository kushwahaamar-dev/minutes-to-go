import { blend, blendColours, type MapTheme } from "../map/theme.ts";
import { bluePaper, whitePaper } from "./mapThemes.ts";
import { DAY, NIGHT, RADIUS, SPACE, TYPE, type Palette } from "./tokens.ts";

export { DAY, NIGHT, RADIUS, SPACE, TYPE, type Palette } from "./tokens.ts";
export { bluePaper, whitePaper } from "./mapThemes.ts";

const STEPS = 48;

/** Darkness in steps fine enough to look smooth and few enough to keep each one. */
const step = (dark: number) => Math.round(Math.min(1, Math.max(0, dark)) * STEPS) / STEPS;

/** The colours of the page for a darkness between 0 (white paper) and 1 (blue paper). */
export function paletteAt(dark: number): Palette {
  return blendColours(DAY, NIGHT, step(dark));
}

/** The same as CSS variables, to put on the root whenever the darkness has moved a step. */
export function paperAt(dark: number): string {
  return Object.entries(paletteAt(dark))
    .map(([name, value]) => `--${name}:${value}`)
    .join(";");
}

/** The map's theme for the same darkness. */
export function themeAt(dark: number): MapTheme {
  return blend(whitePaper, bluePaper, step(dark));
}

/** A size in the text size of the page: 17 px is 1rem, because the page sets its root to 17 px. */
const rem = (px: number) => `${+(px / TYPE.size.text).toFixed(4)}rem`;

/** Everything that never changes, and white paper to begin with. */
export function cssText(): string {
  const { text, plain, size } = TYPE;
  return [
    `:root{${paperAt(0)};${SPACE.map((px, i) => `--s${i}:${px}px`).join(";")};--radius:${RADIUS}px;`,
    `--text:"${text.family}",${text.fallback};--text-plain:${text.plain};--text-strong:${text.strong};`,
    `--plain:"${plain.family}",${plain.fallback};--plain-plain:${plain.plain};--plain-strong:${plain.strong};`,
    `--t-small:${rem(size.small)};--t-text:${rem(size.text)};--t-lead:${rem(size.lead)};--t-figure:${rem(size.figure)}}`,
  ].join("");
}
