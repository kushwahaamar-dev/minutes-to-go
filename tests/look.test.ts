import { describe, expect, it } from "vitest";
import { DAY, NIGHT, cssText, themeAt, type Palette } from "../src/look/index.ts";

const channel = (hex: string, i: number) => {
  const c = parseInt(hex.slice(i, i + 2), 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) =>
  0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
export const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

/** Text needs 4.5. Marks and lines that carry meaning need 3. Quiet streets and hairlines carry nothing, so they are left out. */
const checks = (p: Palette): [string, string, string, number][] => [
  ["ink on ground", p.ink, p.ground, 4.5],
  ["second text on ground", p.mute, p.ground, 4.5],
  ["accent text on ground", p.accent, p.ground, 4.5],
  ["text on accent", p.onAccent, p.accent, 4.5],
  ["lit streets on ground", p.lit, p.ground, 3],
  ["unsure lines on ground", p.unsure, p.ground, 3],
  ["accent on ground", p.accent, p.ground, 3],
  ["lit windows on dark sky", p.lit, p.skyDark, 3],
  ["lit windows on light sky", p.lit, p.skyLight, 3],
];

describe("contrast", () => {
  for (const [name, palette] of [
    ["day", DAY],
    ["night", NIGHT],
  ] as const)
    for (const [what, a, b, least] of checks(palette))
      it(`${name}: ${what} is at least ${least}`, () => {
        expect(contrast(a, b)).toBeGreaterThanOrEqual(least);
      });
});

describe("look", () => {
  it("writes both palettes as variables", () => {
    const css = cssText();
    expect(css).toContain(`--ground:${DAY.ground}`);
    expect(css).toContain(`:root[data-night="1"]{--ground:${NIGHT.ground}`);
  });

  it("gives the map's own theme at the ends and a mix between", () => {
    expect(themeAt(0).name).toBe("plan");
    expect(themeAt(1).name).toBe("orbit");
    const mid = themeAt(0.5);
    expect(mid.ground.land).not.toBe(DAY.ground);
    expect(mid.ground.land).not.toBe(NIGHT.ground);
  });
});
