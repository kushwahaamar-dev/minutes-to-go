import { expect, test } from "vitest";
import { themeAt } from "../../src/look/index.ts";

const STEPS = Array.from({ length: 49 }, (_, i) => i / 48);

const channel = (hex: string, i: number) => {
  const c = parseInt(hex.slice(i, i + 2), 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) =>
  0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

/** The colour of `ink` laid over `paper` with this much of it, as the tone does. */
const over = (ink: string, paper: string, alpha: number) => {
  let out = "#";
  for (let i = 1; i < 7; i += 2) {
    const a = parseInt(ink.slice(i, i + 2), 16);
    const b = parseInt(paper.slice(i, i + 2), 16);
    out += Math.round(a * alpha + b * (1 - alpha))
      .toString(16)
      .padStart(2, "0");
  }
  return out;
};

/** What the map is drawn in, on every step from white paper to blue paper. */
function each(check: (t: ReturnType<typeof themeAt>, step: number) => void) {
  for (const step of STEPS) check(themeAt(step), step);
}

test("streets within reach are ink, above 7 to 1 on the paper and on the water", () => {
  each((t, step) => {
    expect(contrast(t.lit.color, t.ground.land), `step ${step}`).toBeGreaterThan(7);
    expect(contrast(t.lit.color, t.ground.water), `step ${step}`).toBeGreaterThan(7);
  });
});

test("the broken line is above 3 to 1 on the paper and on the tone", () => {
  each((t, step) => {
    expect(contrast(t.unsure.color, t.ground.land), `step ${step}`).toBeGreaterThan(3);
    const tone = over(t.tone.color, t.ground.land, t.tone.alpha);
    expect(contrast(t.unsure.color, tone), `step ${step}`).toBeGreaterThan(3);
  });
});

test("streets out of reach are a quiet 1.4 to 1.8 against the paper, and still show on water and on the tone", () => {
  each((t, step) => {
    const c = contrast(t.quiet.color, t.ground.land);
    expect(c, `step ${step}`).toBeGreaterThan(1.4);
    expect(c, `step ${step}`).toBeLessThan(1.8);
    expect(contrast(t.quiet.color, t.ground.water), `step ${step}`).toBeGreaterThan(1.15);
    const tone = over(t.tone.color, t.ground.land, t.tone.alpha);
    expect(contrast(t.quiet.color, tone), `step ${step}`).toBeGreaterThan(1.15);
  });
});

test("water is a shade away from the paper, and the tone is too", () => {
  each((t, step) => {
    const water = contrast(t.ground.water, t.ground.land);
    expect(water, `step ${step}`).toBeGreaterThan(1.04);
    expect(water, `step ${step}`).toBeLessThan(1.4);
    expect(
      contrast(over(t.tone.color, t.ground.land, t.tone.alpha), t.ground.land),
      `step ${step}`,
    ).toBeGreaterThan(1.07);
  });
});

test("names are ink on a halo of paper, above 7 to 1, and still above 7 to 1 on water and on the tone", () => {
  each((t, step) => {
    const { color, halo } = t.labels;
    expect(color, `step ${step}`).toBe(t.lit.color);
    expect(halo, `step ${step}`).toBe(t.ground.land);
    expect(contrast(color, halo), `step ${step}`).toBeGreaterThan(7);
    expect(contrast(color, t.ground.water), `step ${step}`).toBeGreaterThan(7);
    expect(contrast(color, t.ground.green), `step ${step}`).toBeGreaterThan(7);
  });
});

test("a window listed as open is white with an ink frame, and on blue paper it is the brightest thing", () => {
  each((t, step) => {
    const { open, unsure } = t.marks;
    expect(open.fill, `step ${step}`).toBe("#ffffff");
    expect(contrast(open.edge, open.fill), `step ${step}`).toBeGreaterThan(7);
    expect(contrast(unsure.edge, t.ground.land), `step ${step}`).toBeGreaterThan(7);
  });
  expect(contrast("#ffffff", themeAt(1).ground.land)).toBeGreaterThan(1.9);
  expect(contrast("#ffffff", themeAt(0.5).ground.land)).toBeGreaterThan(
    contrast("#ffffff", themeAt(0).ground.land),
  );
});
