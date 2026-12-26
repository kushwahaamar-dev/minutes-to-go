import { describe, expect, it } from "vitest";
import { dayGrid, unitFor, xOf } from "../src/clock/skyline.ts";

const RATIOS = [1, 1.25, 1.5, 2, 2.625, 3];

describe("the squares of the day", () => {
  it("are whole pixels, fit, and lose little at every width and on every screen", () => {
    for (const dpr of RATIOS)
      for (let css = 320; css <= 2560; css++) {
        const w = Math.round(css * dpr);
        const g = dayGrid(w, dpr);
        const label = `${css} at ${dpr}`;
        expect(Number.isInteger(g.pitch), label).toBe(true);
        expect(g.right - g.left, label).toBe(g.pitch * 96 * g.columns);
        expect(g.left, label).toBeGreaterThanOrEqual(0);
        expect(g.right, label).toBeLessThanOrEqual(w);
        expect(g.pitch - g.gap, label).toBeGreaterThanOrEqual(2);
        expect(g.pitch / dpr, label).toBeLessThanOrEqual(8);
        expect((w - (g.right - g.left)) / w, label).toBeLessThan(css < 560 ? 0.26 : 0.2);
      }
  });

  it("put the hours where they belong", () => {
    const g = dayGrid(780, 2);
    expect(xOf(g, 0)).toBe(g.left);
    expect(xOf(g, 1440)).toBe(g.right);
    expect(xOf(g, 720) - g.left).toBe(g.right - xOf(g, 720));
    for (let q = 0; q <= 96; q++)
      expect((xOf(g, q * 15) - g.left) % (g.pitch * g.columns)).toBe(0);
  });

  it("stand for a round number of toilets that lets the fullest quarter hour fit", () => {
    expect(unitFor(906, 15)).toBe(75);
    expect(unitFor(137, 15)).toBe(10);
    expect(unitFor(7, 15)).toBe(1);
    for (let most = 1; most < 6000; most += 7)
      for (const rows of [6, 9, 15])
        expect(most / unitFor(most, rows)).toBeLessThanOrEqual(rows);
  });
});
