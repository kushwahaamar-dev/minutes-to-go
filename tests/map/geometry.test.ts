import { expect, test } from "vitest";
import { buildGeometry, PIECE_BYTES } from "../../src/map/geometry.ts";
import { makeTown } from "./town.ts";

test("every stretch of every line becomes one piece, with its walking metres laid along the line", () => {
  const { network, streets } = makeTown();
  const g = buildGeometry(network, streets.ground);
  const { lines } = network;
  const stretches = lines.first[lines.a.length] - lines.a.length;
  expect(g.count).toBe(stretches);
  expect(g.pieces.byteLength).toBe(g.count * PIECE_BYTES);
  const f = new Float32Array(g.pieces);
  const u = new Uint32Array(g.pieces);
  // Per line: the last piece ends at the line's walking length.
  const end = new Map<number, number>();
  for (let i = 0; i < g.count; i++) {
    const a = u[i * 10 + 6];
    const b = u[i * 10 + 7];
    end.set(a * 1e6 + b, Math.max(end.get(a * 1e6 + b) ?? 0, f[i * 10 + 5]));
  }
  for (let i = 0; i < lines.a.length; i++)
    expect(end.get(lines.a[i] * 1e6 + lines.b[i])).toBeCloseTo(lines.metres[i], 1);
});

test("positions fit a float exactly: they are counted from the middle of the city", () => {
  const { network, streets } = makeTown({ cols: 120, rows: 90 });
  const g = buildGeometry(network, streets.ground);
  const f = new Float32Array(g.pieces);
  for (let i = 0; i < g.count; i++)
    for (let k = 0; k < 4; k++) expect(Number.isInteger(f[i * 10 + k])).toBe(true);
});

test("the ground is cut into triangles", () => {
  const { network, streets } = makeTown();
  const g = buildGeometry(network, streets.ground);
  for (const kind of ["land", "water", "green"] as const) {
    expect(g.ground[kind].length).toBeGreaterThan(0);
    expect(g.ground[kind].length % 6).toBe(0);
  }
});
