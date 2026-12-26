import { beforeAll, describe, expect, test } from "vitest";
import { mercator, metresPerUnit } from "../../data/streets/geo.ts";
import { Router, incidence, type Graph } from "../../data/streets/graph.ts";
import { KINDS } from "../../data/streets/finish.ts";
import { buildNetwork, type Network } from "../../data/streets/network.ts";
import { graphOfStreets } from "../../data/streets/proof.ts";
import { QUANTUM } from "../../src/city/sections.ts";
import { LAT0, LON0, hand, lonlat } from "./map.ts";

// What the made-up district must turn into, worked out on paper from tests/streets/map.ts.

let net: Network;
let g: Graph;
let router: Router;
let mpu: number;

const unit = (x: number, y: number): [number, number] => mercator(...lonlat(x, y));

/** The joint within `reach` metres of a place, or -1. */
function joint(x: number, y: number, reach = 3): number {
  const [ux, uy] = unit(x, y);
  const { x: jx, y: jy } = net.finished.joints;
  let best = -1;
  let bd = reach / mpu;
  for (let i = 0; i < jx.length; i++) {
    const d = Math.hypot(jx[i]! - ux, jy[i]! - uy);
    if (d <= bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

function walk(from: [number, number], to: [number, number]): number {
  const a = joint(...from);
  const b = joint(...to);
  expect(a, `a joint at ${from}`).toBeGreaterThanOrEqual(0);
  expect(b, `a joint at ${to}`).toBeGreaterThanOrEqual(0);
  return router.between(a, b, 100000);
}

const lines = () => net.finished.lines;

/** Every point of every line, in metres east and north of the origin, with the line's kind. */
function points(): { x: number; y: number; kind: string; line: number }[] {
  const L = lines();
  const [ox, oy] = unit(0, 0);
  const out = [];
  for (let i = 0; i < L.a.length; i++)
    for (let p = L.first[i]!; p < L.first[i + 1]!; p++)
      out.push({
        x: (L.x[p]! - ox) * mpu,
        y: -(L.y[p]! - oy) * mpu,
        kind: KINDS[L.kind[i]!]!,
        line: i,
      });
  return out;
}

beforeAll(() => {
  const h = hand();
  mpu = metresPerUnit(unit(0, 0)[1]);
  net = buildNetwork(h.source, mpu);
  g = graphOfStreets({ joints: net.finished.joints, lines: net.finished.lines });
  router = new Router(g, incidence(g));
});

describe("the made-up district", () => {
  test("is one piece, and all the streets that should be there are", () => {
    expect(net.stats.islands).toBe(0);
    const names = new Set(net.finished.names);
    for (const n of [
      "Rue Ouest",
      "Rue Haute",
      "Pont",
      "Tunnel",
      "Avenue Large",
      "Rue Dual",
      "Escalier",
      "Rond-Point",
    ])
      expect(names).toContain(n);
    expect(names).not.toContain("Cour");
    expect(names).not.toContain("Rue Dehors");
  });

  test("a bridge and a tunnel do not touch the street they cross", () => {
    expect(joint(150, 0)).toBe(-1);
    expect(joint(250, 0)).toBe(-1);
    // a bridge that shares a node with the street under it is still not joined to it
    expect(joint(50, 0)).toBe(-1);
    expect(walk([50, -60], [50, 60])).toBeCloseTo(120, -1);
    // over the bridge is 120 m; going round is far more
    expect(walk([150, -60], [150, 60])).toBeCloseTo(120, -1);
    expect(walk([250, -60], [250, 60])).toBeCloseTo(120, -1);
    const bridge = points().filter((p) => p.kind === "bridge" && p.x > 100);
    expect(bridge.length).toBeGreaterThan(0);
    expect(bridge.every((p) => Math.abs(p.x - 150) < 1.5)).toBe(true);
  });

  test("a square is crossed by lines that go round its hole", () => {
    const squareLines = points().filter((p) => p.kind === "square");
    expect(squareLines.length).toBeGreaterThan(0);
    // the hole is x 520..540, y 20..40: no square line has a point inside it
    expect(squareLines.some((p) => p.x > 521 && p.x < 539 && p.y > 21 && p.y < 39)).toBe(
      false,
    );
    // the way round from the west door to the east door: 2 x 42.4 m through the north or south door
    const across = walk([500, 30], [560, 30]);
    expect(across).toBeGreaterThan(80);
    expect(across).toBeLessThan(90);
    // straight across the square from north door to south door cannot pass the hole either
    expect(walk([530, 0], [530, 60])).toBeGreaterThan(65);
  });

  test("pavements on both sides are folded into their street, and the path off one stays joined", () => {
    const along = points().filter((p) => p.x > 20 && p.x < 380 && p.y > 150 && p.y < 250);
    expect(
      along.filter(
        (p) =>
          (Math.abs(p.y - 200) > 1.5 && p.x < 99) ||
          (Math.abs(p.y - 200) > 1.5 && p.x > 101),
      ).length,
    ).toBe(0);
    // 380 m of pavement on each side
    expect(net.stats.pavementKm).toBeCloseTo(0.8, 1);
    // from the avenue's west end to the end of the path's street: 100 along, 6 to the street, 54 up the path
    expect(walk([0, 200], [100, 260])).toBeCloseTo(160, -1);
    // the crossing between the two pavements is gone with them
    expect(joint(200, 200, 12)).toBe(-1);
  });

  test("a crossing that is the only link stays", () => {
    expect(Math.abs(walk([150, 300], [150, 340]) - 40)).toBeLessThan(1);
    expect(joint(40, 340)).toBeGreaterThanOrEqual(0);
    expect(net.stats.crossingsKept).toBeGreaterThanOrEqual(1);
  });

  test("a private courtyard and an indoor passage are left out", () => {
    expect(joint(350, 0, 5)).toBe(-1);
    expect(joint(350, -40, 5)).toBe(-1);
    expect(
      points().some(
        (p) =>
          p.y < -61 ||
          (p.x > 195 && p.x < 205 && p.y < -5 && p.y > -55 && p.kind !== "street"),
      ),
    ).toBe(false);
  });

  test("a closed gate ends a path, an open one lets it through", () => {
    // shut: down 50 m to the open path, along it 200 m, up 50 m again. Open it, and this would be 200.
    expect(walk([0, 400], [200, 400])).toBeCloseTo(300, -1);
    // open: straight along the path
    expect(walk([0, 450], [200, 450])).toBeCloseTo(200, -1);
  });

  test("steps are kept apart from the streets and marked", () => {
    const L = lines();
    const steps = Array.from({ length: L.a.length }, (_, i) => i).filter(
      (i) => KINDS[L.kind[i]!] === "steps",
    );
    expect(steps.length).toBe(1);
    expect(Math.abs(L.metres[steps[0]!]! - 60)).toBeLessThan(1);
    expect(joint(260, 500)).toBeGreaterThanOrEqual(0);
    expect(joint(260, 440)).toBeGreaterThanOrEqual(0);
  });

  test("a street that crosses the city border is cut there", () => {
    const farEast = Math.max(...points().map((p) => p.x));
    expect(farEast).toBeGreaterThan(699);
    expect(farEast).toBeLessThan(701);
    // Rue Frontiere ends at the border, in a joint of its own
    const end = joint(700, 100, 2);
    expect(end).toBeGreaterThanOrEqual(0);
    expect(walk([0, 100], [700, 100])).toBeCloseTo(700, -1);
    // Rue Boucle leaves and comes back: both loose ends are there
    expect(joint(700, 300, 2)).toBeGreaterThanOrEqual(0);
    expect(joint(700, 350, 2)).toBeGreaterThanOrEqual(0);
  });

  test("a stub of a few metres is taken off, a short street is not", () => {
    expect(joint(300, 7, 2)).toBe(-1);
    expect(joint(100, 25, 2)).toBeGreaterThanOrEqual(0);
  });

  test("junctions a couple of metres apart become one", () => {
    const L = lines();
    const side = Array.from({ length: L.a.length }, (_, i) => i).filter((i) =>
      ["Rue Quinze", "Rue Seize"].includes(net.finished.names[L.name[i]!]!),
    );
    expect(side.length).toBe(2);
    const meet = joint(0, -29, 2.5);
    expect(meet).toBeGreaterThanOrEqual(0);
    for (const i of side) expect([L.a[i], L.b[i]]).toContain(meet);
    expect(joint(0, -30, 0.3) === meet || joint(0, -30, 0.3) === -1).toBe(true);
  });

  test("a ring with one way in is one line that starts and ends in the same joint", () => {
    const L = lines();
    const loops = Array.from({ length: L.a.length }, (_, i) => i).filter(
      (i) => L.a[i] === L.b[i],
    );
    expect(loops.length).toBe(1);
    expect(L.metres[loops[0]!]).toBeCloseTo(180, -1);
  });

  test("every position is on the grid and every line has its joints at both ends", () => {
    const L = lines();
    expect(
      L.x.every((v) => v % QUANTUM === 0) && L.y.every((v) => v % QUANTUM === 0),
    ).toBe(true);
    for (let i = 0; i < L.a.length; i++) {
      const lo = L.first[i]!;
      const hi = L.first[i + 1]! - 1;
      expect([L.x[lo], L.y[lo]]).toEqual([
        net.finished.joints.x[L.a[i]!],
        net.finished.joints.y[L.a[i]!],
      ]);
      expect([L.x[hi], L.y[hi]]).toEqual([
        net.finished.joints.x[L.b[i]!],
        net.finished.joints.y[L.b[i]!],
      ]);
      expect(L.a[i]).toBeLessThanOrEqual(L.b[i]!);
    }
  });

  test("joints are only where lines meet or end", () => {
    const degree = new Uint32Array(net.finished.joints.x.length);
    const L = lines();
    for (let i = 0; i < L.a.length; i++) {
      degree[L.a[i]!]!++;
      degree[L.b[i]!]!++;
    }
    for (let j = 0; j < degree.length; j++)
      expect(degree[j], `joint ${j}`).toBeGreaterThan(0);
    // a joint of two lines is allowed only where something changes: here, name or kind
    const L2 = lines();
    for (let j = 0; j < degree.length; j++) {
      if (degree[j] !== 2) continue;
      const mine = Array.from({ length: L2.a.length }, (_, i) => i).filter(
        (i) => L2.a[i] === j || L2.b[i] === j,
      );
      if (mine.length !== 2) continue;
      const [p, q] = mine as [number, number];
      expect(
        L2.kind[p] !== L2.kind[q] || L2.name[p] !== L2.name[q],
        `joint ${j} joins two lines that look alike`,
      ).toBe(true);
    }
  });
});

test("the origin of the test map is where the helper says", () => {
  expect(lonlat(0, 0)).toEqual([LON0, LAT0]);
});
