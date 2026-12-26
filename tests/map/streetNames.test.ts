import { describe, expect, test } from "vitest";
import { WORLD } from "../../src/core/types.ts";
import { createEngine } from "../../src/engine/engine.ts";
import { buildBlocks } from "../../src/map/blocks.ts";
import { whitePaper, bluePaper } from "../../src/look/index.ts";
import { furnish, paintOverlay, type Choice } from "../../src/map/paint.ts";
import { touches } from "../../src/map/shapes.ts";
import { cameraOf, mercatorX, mercatorY, project } from "../../src/map/view.ts";
import type { MapTheme } from "../../src/map/theme.ts";
import { realCity } from "../real.ts";

interface Call {
  name: string;
  args: unknown[];
  font: string;
  fill: string;
  stroke: string;
}

/** A canvas that records what is drawn and measures a letter as 6.5 px wide. */
function recorder() {
  const calls: Call[] = [];
  const state: Record<string, unknown> = { font: "", fillStyle: "", strokeStyle: "" };
  const ctx = new Proxy(state, {
    get(target, key: string) {
      if (key === "measureText") return (t: string) => ({ width: t.length * 6.5 });
      if (key === "getTransform") return () => ({ a: 1 });
      if (key in target) return target[key];
      return (...args: unknown[]) =>
        calls.push({
          name: key,
          args,
          font: String(target.font),
          fill: String(target.fillStyle),
          stroke: String(target.strokeStyle),
        });
    },
    set(target, key: string, value) {
      target[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls };
}

const phone = (lon: number, lat: number, zoom: number) =>
  cameraOf({ lon, lat, zoom }, 390, 484);

async function town(id: string) {
  const city = await realCity(id);
  if (!city) throw new Error(`no files for ${id}`);
  const network = await createEngine().load(city.streets, city.list);
  return { city, network };
}

/** The streets of a city, painted once the build is through. */
async function streetsOf(id: string) {
  const { city, network } = await town(id);
  const furniture = furnish();
  await new Promise<void>((done) => {
    furniture.streets.setCity(network, city.streets.names, done);
    furniture.streets.begin();
  });
  furniture.marks.setToilets(network.toilets);
  return { furniture, network, city };
}

describe("the blocks of a city", () => {
  test("a block has one name, and the blocks hold every drawn metre of the named streets once", async () => {
    const { network } = await town("paris");
    const blocks = buildBlocks(network);
    const { lines } = network;
    let want = 0;
    for (let l = 0; l < lines.a.length; l++) {
      if (lines.name[l] === 0 || ![0, 1, 4, 5].includes(lines.kind[l]!)) continue;
      for (let p = lines.first[l]! + 1; p < lines.first[l + 1]!; p++)
        want += Math.hypot(lines.x[p]! - lines.x[p - 1]!, lines.y[p]! - lines.y[p - 1]!);
    }
    const got = blocks.length.reduce((a, b) => a + b, 0);
    expect(got / want).toBeGreaterThan(0.999);
    expect(got / want).toBeLessThan(1.001);
    expect(blocks.count).toBeGreaterThan(5000);
    for (let b = 0; b < blocks.count; b += 97) expect(blocks.name[b]).toBeGreaterThan(0);
  });
});

describe("the names of streets", () => {
  const BOURSE = { lon: 2.341, lat: 48.869 };

  test("none below the zoom where a block can carry a name", async () => {
    const { furniture } = await streetsOf("paris");
    const { ctx, calls } = recorder();
    paintOverlay(ctx, phone(BOURSE.lon, BOURSE.lat, 15), furniture, whitePaper);
    expect(calls.filter((c) => c.name === "fillText")).toHaveLength(0);
  });

  test("upright, in one size, none touching another or the edge, and the same street not twice in a short stretch", async () => {
    const { furniture } = await streetsOf("paris");
    for (const zoom of [16, 16.5, 17, 17.5, 18]) {
      for (const [dx, dy] of [
        [0, 0],
        [0.004, 0.002],
        [-0.006, 0.003],
      ] as const) {
        const cam = phone(BOURSE.lon + dx, BOURSE.lat + dy, zoom);
        const { ctx, calls } = recorder();
        const { streets } = paintOverlay(ctx, cam, furniture, whitePaper);
        const why = `zoom ${zoom} at ${dx}, ${dy}`;
        for (const s of streets) {
          expect(Math.cos(s.angle), why).toBeGreaterThanOrEqual(0);
          expect(s.angle, why).toBeGreaterThanOrEqual(-Math.PI / 2);
          expect(s.angle, why).toBeLessThan(Math.PI / 2);
        }
        streets.forEach((a, i) =>
          streets.slice(i + 1).forEach((b) => expect(touches(a, b), why).toBe(false)),
        );
        const sizes = new Set(
          calls
            .filter(
              (c) => c.name === "fillText" && streets.some((s) => s.text === c.args[0]),
            )
            .map((c) => c.font),
        );
        expect(sizes.size, why).toBeLessThanOrEqual(1);
        const names = streets.map((s) => s.text);
        expect(new Set(names).size, why).toBeGreaterThan(names.length - 3);
        expect(streets.length, why).toBeLessThanOrEqual(14);
      }
    }
  });

  test("some are drawn at street scale in Paris and in New York", async () => {
    for (const [id, lon, lat] of [
      ["paris", 2.341, 48.869],
      ["newyork", -73.9855, 40.758],
    ] as const) {
      const { furniture } = await streetsOf(id);
      const { ctx } = recorder();
      const { streets } = paintOverlay(ctx, phone(lon, lat, 17), furniture, whitePaper);
      expect(streets.length, id).toBeGreaterThan(0);
      const laptop = cameraOf({ lon, lat, zoom: 17 }, 1060, 703);
      const wide = paintOverlay(recorder().ctx, laptop, furniture, whitePaper);
      expect(wide.streets.length, id).toBeGreaterThan(5);
    }
  });

  test("never over a toilet, the corner or the red way, and the chosen toilet, corner and way keep 28 px of clear space", async () => {
    const { furniture, network } = await streetsOf("paris");
    const cam = phone(BOURSE.lon, BOURSE.lat, 17);
    furniture.marks.setStates(network.toilets.map(() => "open" as const));
    const x = mercatorX(BOURSE.lon) * WORLD;
    const y = mercatorY(BOURSE.lat) * WORLD;
    const here = project(cam, x, y);
    furniture.choice = {
      corner: { x, y },
      path: {
        points: Int32Array.from([
          x,
          y,
          x + 9000,
          y + 1500,
          x + 12000,
          y - 8000,
          x - 3000,
          y - 13000,
        ]),
        metres: 300,
        steps: false,
      } as never,
    };
    const { ctx } = recorder();
    const { streets, names } = paintOverlay(ctx, cam, furniture, whitePaper);
    const route: [number, number][] = [];
    const points = (furniture.choice.path as { points: Int32Array }).points;
    for (let i = 0; i < points.length - 2; i += 2) {
      const [ax, ay] = project(cam, points[i]!, points[i + 1]!);
      const [bx, by] = project(cam, points[i + 2]!, points[i + 3]!);
      for (let k = 0; k <= 40; k++)
        route.push([ax + ((bx - ax) * k) / 40, ay + ((by - ay) * k) / 40]);
    }
    expect(here[0]).toBeGreaterThan(0);
    expect(streets.length).toBeGreaterThan(0);
    const distance = (s: (typeof streets)[number], px: number, py: number) => {
      const dx = px - s.x;
      const dy = py - s.y;
      const along = Math.abs(dx * Math.cos(s.angle) + dy * Math.sin(s.angle)) - s.along;
      const across =
        Math.abs(-dx * Math.sin(s.angle) + dy * Math.cos(s.angle)) - s.across;
      return Math.hypot(Math.max(along, 0), Math.max(across, 0));
    };
    for (const s of streets)
      for (const [px, py] of route)
        expect(distance(s, px, py)).toBeGreaterThanOrEqual(28);
    for (const n of names)
      for (const [px, py] of route) {
        const inside = px > n[0] && px < n[2] && py > n[1] && py < n[3];
        expect(inside).toBe(false);
      }
    const marks = furniture.marks.place(whitePaper, cam);
    for (const s of streets)
      for (const m of marks)
        expect(distance(s, m.px, m.py)).toBeGreaterThan(m.size / 2 - 1);
  });

  test("ink on paper above 4.5 to 1, by day and by night: the name is drawn in the ink, on the paper of the page", async () => {
    const { furniture } = await streetsOf("paris");
    const lum = (hex: string) => {
      const c = (i: number) => {
        const v = parseInt(hex.slice(i, i + 2), 16) / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * c(1) + 0.7152 * c(3) + 0.0722 * c(5);
    };
    for (const theme of [whitePaper, bluePaper] as MapTheme[]) {
      const { ctx, calls } = recorder();
      const { streets } = paintOverlay(ctx, phone(2.341, 48.869, 17.5), furniture, theme);
      expect(streets.length).toBeGreaterThan(0);
      for (const c of calls.filter((c) => c.name === "fillText")) {
        if (!streets.some((s) => s.text === c.args[0])) continue;
        expect(c.fill).toBe(theme.labels.color);
      }
      // the paper cut out under the name is the paper of the page
      const cuts = calls.filter((c) => c.name === "fillRect");
      expect(cuts.length).toBeGreaterThanOrEqual(streets.length);
      for (const c of cuts) expect(c.fill).toBe(theme.labels.halo);
      // each cut is wider than its name and taller than the letters, so the name stands on paper only
      streets.forEach((street, i) => {
        const cut = cuts[i]!.args as number[];
        expect(cut[2]!).toBeGreaterThanOrEqual(street.text.length * 6.5 + 6 - 1e-9);
        expect(cut[3]!).toBeGreaterThanOrEqual(theme.labels.streets.size);
      });
      const [a, b] = [lum(theme.labels.color), lum(theme.labels.halo)].sort(
        (p, q) => q - p,
      );
      expect((a! + 0.05) / (b! + 0.05)).toBeGreaterThan(4.5);
    }
  });
});

describe("place names give way to what was chosen", () => {
  const lon = 8.54;
  const lat = 47.37;
  const cam = cameraOf({ lon, lat, zoom: 13 }, 390, 600);
  const x = mercatorX(lon) * WORLD;
  const y = mercatorY(lat) * WORLD;
  const near = (dx: number, dy: number) => {
    const per = WORLD / (512 * 2 ** 13);
    return { x: x + dx * per, y: y + dy * per };
  };
  const toilet = {
    id: "t",
    from: "list",
    name: "t",
    where: null,
    lon,
    lat,
    kind: "street",
    working: true,
    note: null,
    hours: { raw: null, read: "none", seasons: [], holidays: null },
    access: "public",
    urinalOnly: false,
    free: true,
    price: null,
    stepFree: true,
    baby: false,
    touched: null,
    link: null,
  } as never;

  function drawn(choice: Choice) {
    const furniture = furnish();
    furniture.marks.setToilets([toilet]);
    furniture.marks.setStates(["open"]);
    furniture.labels.setLabels([
      { text: "Seefeld", ...near(0, 36), kind: "district", rank: 0 },
    ]);
    furniture.choice = choice;
    const { ctx, calls } = recorder();
    paintOverlay(ctx, cam, furniture, whitePaper);
    return calls.filter((c) => c.name === "fillText").map((c) => c.args[0]);
  }

  test("a name stands where nothing is chosen", () => {
    expect(drawn({})).toContain("Seefeld");
  });

  test("a name within 28 px of the chosen toilet is not drawn", () => {
    expect(drawn({ toilet: 0 })).not.toContain("Seefeld");
  });

  test("a name within 28 px of the corner is not drawn", () => {
    expect(drawn({ corner: near(0, -10) })).not.toContain("Seefeld");
  });

  test("a name within 28 px of the way is not drawn", () => {
    const a = near(-60, 62);
    const b = near(60, 62);
    const path = {
      points: Int32Array.from([a.x, a.y, b.x, b.y]),
      metres: 100,
      steps: false,
      legs: [],
      door: { metres: 0, side: "here" as const },
    };
    expect(drawn({ path })).not.toContain("Seefeld");
  });
});
