import { describe, expect, it } from "vitest";
import {
  DAY,
  NIGHT,
  cssText,
  paletteAt,
  paperAt,
  themeAt,
  type Palette,
} from "../src/look/index.ts";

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

/** Text needs 4.5. Marks and lines that carry meaning need 3. Hairlines carry nothing, so they are left out. */
const checks = (p: Palette): [string, string, string, number][] => [
  ["ink on paper", p.ink, p.ground, 7],
  ["second text on paper", p.mute, p.ground, 4.5],
  ["text on the seal", p.onAccent, p.accent, 4.5],
  ["streets within reach on paper", p.lit, p.ground, 7],
  ["broken lines on paper", p.unsure, p.ground, 3],
  ["the broken line of the map on paper", p.broken, p.ground, 3],
  ["the seal on paper", p.accent, p.ground, 3],
  ["a window and its frame", p.window, p.ink, 7],
  ["bars on the white hours", p.ink, p.skyLight, 7],
  ["bars on the blue hours", p.ink, p.skyDark, 7],
  ["the broken outline on the white hours", p.unsure, p.skyLight, 3],
  ["the broken outline on the blue hours", p.unsure, p.skyDark, 3],
];

const STEPS = Array.from({ length: 49 }, (_, i) => i / 48);

describe("contrast on white paper, on blue paper and on every step between", () => {
  for (const [what, , , least] of checks(DAY))
    it(`${what} is at least ${least}`, () => {
      for (const dark of STEPS) {
        const [, a, b] = checks(paletteAt(dark)).find(([name]) => name === what)!;
        expect(contrast(a, b), `darkness ${dark}`).toBeGreaterThanOrEqual(least);
      }
    });

  it("streets out of reach stay quiet and can still be seen", () => {
    for (const dark of STEPS) {
      const p = paletteAt(dark);
      expect(contrast(p.quiet, p.ground), `darkness ${dark}`).toBeGreaterThan(1.4);
      expect(contrast(p.quiet, p.ground), `darkness ${dark}`).toBeLessThan(1.8);
    }
  });
});

describe("look", () => {
  it("starts on white paper", () => {
    expect(cssText()).toContain(`--ground:${DAY.ground}`);
  });

  it("changes the paper and never the ink", () => {
    for (const dark of STEPS) {
      const p = paletteAt(dark);
      expect([p.ink, p.lit, p.window, p.accent]).toEqual([
        DAY.ink,
        DAY.lit,
        DAY.window,
        DAY.accent,
      ]);
    }
    expect(paperAt(1)).toContain(`--ground:${NIGHT.ground}`);
    expect(paperAt(0.5)).not.toContain(`--ground:${DAY.ground}`);
  });

  it("gives the map the same papers", () => {
    expect(themeAt(0).ground.land).toBe(DAY.ground);
    expect(themeAt(1).ground.land).toBe(NIGHT.ground);
    expect(themeAt(0.5).ground.land).toBe(paletteAt(0.5).ground);
    expect(themeAt(0.5).lit.color).toBe(DAY.ink);
  });
});
