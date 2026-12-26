import { describe, expect, it } from "vitest";
import { FAR, type Lines } from "../../src/core/types.ts";
import { litIn, shareFrame, TOLERANCE } from "../../src/share/frame.ts";

/**
 * A square grid of streets, one unit of the world to a metre, `side` joints on a side.
 * Joint (i, j) has number j * side + i. `open[joint]` is the distance in decimetres to an open toilet.
 */
function grid(side: number, near: (i: number, j: number) => boolean) {
  const x: number[] = [];
  const y: number[] = [];
  const open: number[] = [];
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      x.push(i * 100);
      y.push(j * 100);
      open.push(near(i, j) ? 0 : FAR);
    }
  const a: number[] = [];
  const b: number[] = [];
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      if (i + 1 < side) (a.push(j * side + i), b.push(j * side + i + 1));
      if (j + 1 < side) (a.push(j * side + i), b.push((j + 1) * side + i));
    }
  const lines = {
    a: Uint32Array.from(a),
    b: Uint32Array.from(b),
    metres: Float32Array.from(a.map(() => 100)),
    kind: Uint8Array.from(a.map(() => 0)),
  } as unknown as Lines;
  return {
    net: { joints: { x: Int32Array.from(x), y: Int32Array.from(y) }, lines },
    open: Uint16Array.from(open),
  };
}

const LIMIT = 6000;

describe("how much of a frame is lit", () => {
  const { net, open } = grid(40, (i) => i < 10);

  it("counts the lit share of the street length in the whole city", () => {
    const { lit, all } = litIn(net, open, LIMIT, false);
    expect(all).toBeCloseTo(2 * 39 * 40 * 100);
    expect(lit / all).toBeGreaterThan(0.2);
    expect(lit / all).toBeLessThan(0.3);
  });

  it("counts only the streets inside the box", () => {
    const box = { x0: -50, y0: -50, x1: 950, y1: 3950 };
    const { lit, all } = litIn(net, open, LIMIT, false, box);
    expect(lit / all).toBeGreaterThan(0.9);
    expect(all).toBeLessThan(2 * 39 * 40 * 100 * 0.3);
  });

  it("leaves steps out when the walk is step-free", () => {
    const stairs = { ...net, lines: { ...net.lines, kind: net.lines.kind.map(() => 3) } };
    expect(litIn(stairs as typeof net, open, LIMIT, true).lit).toBe(0);
  });
});

describe("the frame of a picture that is shared", () => {
  const centre = { x: 500, y: 2000 };
  // a corner of the city is lit, as Lower Manhattan is, and most of the rest is not
  const { net, open } = grid(60, (i, j) => i < 12 && j > 20 && j < 40);
  const city = litIn(net, open, LIMIT, false);
  const figure = city.lit / city.all;

  it("shows a lit share within a few points of the city's figure", () => {
    const f = shareFrame({
      net,
      open,
      limit: LIMIT,
      stepFree: false,
      centre,
      aspect: 1,
      unitsPerMetre: 1,
      least: 1000,
    });
    expect(figure).toBeLessThan(0.1);
    expect(Math.abs(f.share - figure)).toBeLessThanOrEqual(TOLERANCE);
    expect(f.city).toBeCloseTo(figure);
  });

  it("is wider than the lit corner it started on", () => {
    const f = shareFrame({
      net,
      open,
      limit: LIMIT,
      stepFree: false,
      centre,
      aspect: 1,
      unitsPerMetre: 1,
      least: 1000,
    });
    const small = litIn(net, open, LIMIT, false, {
      x0: centre.x - 500,
      x1: centre.x + 500,
      y0: centre.y - 500,
      y1: centre.y + 500,
    });
    expect(small.lit / small.all).toBeGreaterThan(figure + TOLERANCE);
    expect(f.bounds.x1 - f.bounds.x0).toBeGreaterThan(1000);
  });

  it("takes the shape of the picture", () => {
    const wide = shareFrame({
      net,
      open,
      limit: LIMIT,
      stepFree: false,
      centre,
      aspect: 2.3,
      unitsPerMetre: 1,
      least: 1000,
    });
    const w = wide.bounds.x1 - wide.bounds.x0;
    const h = wide.bounds.y1 - wide.bounds.y0;
    expect(w / h).toBeCloseTo(2.3);
  });

  it("is the whole city when nothing smaller says the same", () => {
    const even = grid(30, (i) => i % 2 === 0);
    const all = litIn(even.net, even.open, LIMIT, false);
    const f = shareFrame({
      net: even.net,
      open: even.open,
      limit: LIMIT,
      stepFree: false,
      centre: { x: 1400, y: 1400 },
      aspect: 1,
      unitsPerMetre: 1,
      least: 100,
    });
    expect(Math.abs(f.share - all.lit / all.all)).toBeLessThanOrEqual(TOLERANCE);
  });
});
