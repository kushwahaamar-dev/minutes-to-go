import { expect, test } from "vitest";
import { themeAt } from "../../src/look/index.ts";
import { lookAt } from "../../src/map/look.ts";
import { day } from "../../src/map/themes.ts";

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

test("the broken line is about 3.2 to 1 on the paper, so that the streets within reach are plainly heavier", () => {
  each((t, step) => {
    const c = contrast(t.unsure.color, t.ground.land);
    expect(c, `step ${step}`).toBeGreaterThan(3.1);
    expect(c, `step ${step}`).toBeLessThan(3.6);
    expect(contrast(t.lit.color, t.ground.land), `step ${step}`).toBeGreaterThan(2 * c);
  });
});

test("the broken line is thinner than a lit street at every zoom and on every screen", () => {
  for (const dpr of [1, 2, 3])
    for (let zoom = 8; zoom <= 20; zoom += 0.5) {
      const look = lookAt(day, zoom, dpr, 1);
      for (let kind = 0; kind < look.widths.length; kind++) {
        const unsure = Math.max(
          Math.min(look.widths[kind]! * look.scale[1], look.cap),
          look.floor[1],
        );
        const lit = Math.max(look.widths[kind]! * look.scale[2], look.floor[2]);
        expect(unsure, `zoom ${zoom} dpr ${dpr} kind ${kind}`).toBeLessThan(lit);
      }
    }
});

test("a lit street is never thinner than a device pixel and never loses ink", () => {
  for (const dpr of [1, 2, 3])
    for (let zoom = 6; zoom <= 20; zoom += 0.5) {
      const look = lookAt(day, zoom, dpr, 1);
      expect(look.floor[2], `zoom ${zoom} dpr ${dpr}`).toBeGreaterThanOrEqual(1);
      expect(look.fade[2]).toBe(0);
    }
});

test("streets out of reach are a quiet 1.4 to 1.8 against the paper, and still show on water", () => {
  each((t, step) => {
    const c = contrast(t.quiet.color, t.ground.land);
    expect(c, `step ${step}`).toBeGreaterThan(1.4);
    expect(c, `step ${step}`).toBeLessThan(1.8);
    expect(contrast(t.quiet.color, t.ground.water), `step ${step}`).toBeGreaterThan(1.15);
  });
});

test("water is a shade away from the paper, and the sea beyond the data is the same colour as water", () => {
  each((t, step) => {
    const water = contrast(t.ground.water, t.ground.land);
    expect(water, `step ${step}`).toBeGreaterThan(1.04);
    expect(water, `step ${step}`).toBeLessThan(1.4);
    expect(t.ground.sea, `step ${step}`).toBe(t.ground.water);
  });
});

test("names are ink on a halo of paper, above 7 to 1, and still above 7 to 1 on water", () => {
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
