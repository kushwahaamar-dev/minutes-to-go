import { expect, test } from "vitest";
import { WORLD, type Label } from "../../src/core/types.ts";
import { Labels, plainName, type Box } from "../../src/map/labels.ts";
import { whitePaper } from "../../src/look/index.ts";
import { cameraOf, mercatorX, mercatorY, project } from "../../src/map/view.ts";

interface Drawn {
  text: string;
  x: number;
  y: number;
  halo: string;
  ink: string;
}

/** A canvas that only records the names, with a letter 6 px wide. */
function recorder() {
  const drawn: Drawn[] = [];
  const state = { strokeStyle: "", fillStyle: "", font: "" };
  const ctx = new Proxy(state, {
    get(target, key) {
      if (key === "measureText") return (t: string) => ({ width: t.length * 6 });
      if (key === "strokeText") return () => undefined;
      if (key === "fillText")
        return (text: string, x: number, y: number) =>
          drawn.push({ text, x, y, halo: target.strokeStyle, ink: target.fillStyle });
      return Reflect.get(target, key);
    },
    set: (target, key, value) => Reflect.set(target, key, value),
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, drawn };
}

const view = { lon: 8.54, lat: 47.37, zoom: 13 };
const here = (dx: number, dy: number) => {
  const cam = cameraOf(view, 400, 600);
  return [
    (mercatorX(view.lon) + dx) * WORLD,
    (mercatorY(view.lat) + dy) * WORLD,
    cam,
  ] as const;
};

/** A hundred names on a grid across the view, some more important than others. */
function crowd(): Label[] {
  const labels: Label[] = [];
  for (let i = 0; i < 100; i++) {
    const [x, y] = here(((i % 10) - 5) * 0.00001, (Math.floor(i / 10) - 5) * 0.00001);
    labels.push({
      text: `Quarter number ${i}`,
      x,
      y,
      kind: i % 3 === 0 ? "quarter" : "park",
      rank: i % 4,
    });
  }
  return labels;
}

function paint(labels: Labels, width: number, dx = 0, avoid: Box[] = []) {
  const { ctx, drawn } = recorder();
  const cam = cameraOf({ ...view, lon: view.lon + dx }, width, 600);
  labels.paint(ctx, cam, whitePaper, avoid);
  return { drawn, cam };
}

test("names are written as people write them", () => {
  expect(plainName("3e Arrondissement")).toBe("3e arrondissement");
  expect(plainName("1er Arrondissement")).toBe("1er arrondissement");
  expect(plainName("Arrondissement Nord")).toBe("Arrondissement Nord");
  expect(plainName("西環 Sai Wan")).toBe("Sai Wan");
  expect(plainName("Mitte")).toBe("Mitte");
});

test("a phone shows about twelve names at most, a laptop eighteen", () => {
  const labels = new Labels();
  labels.setLabels(crowd());
  expect(paint(labels, 390).drawn.length).toBeLessThanOrEqual(12);
  expect(paint(labels, 1000).drawn.length).toBeLessThanOrEqual(18);
  expect(paint(labels, 390).drawn.length).toBeGreaterThan(3);
});

test("names are ink on a halo of paper", () => {
  const labels = new Labels();
  labels.setLabels(crowd());
  for (const d of paint(labels, 390).drawn) {
    expect(d.ink).toBe(whitePaper.labels.color);
    expect(d.halo).toBe(whitePaper.ground.land);
  }
});

test("no two names touch, and none touches a mark", () => {
  const labels = new Labels();
  labels.setLabels(crowd());
  const mark: Box = [150, 250, 170, 270];
  const { drawn } = paint(labels, 390, 0, [mark]);
  const boxes = drawn.map((d): Box => {
    const w = d.text.length * 6;
    return [d.x - w / 2, d.y - 6, d.x + w / 2, d.y + 6];
  });
  boxes.forEach((a, i) => {
    expect(a[0] < mark[2] && a[2] > mark[0] && a[1] < mark[3] && a[3] > mark[1]).toBe(
      false,
    );
    boxes.slice(i + 1).forEach((b) => {
      expect(a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]).toBe(false);
    });
  });
});

test("names stay where they are while the map moves", () => {
  const labels = new Labels();
  labels.setLabels(crowd());
  const first = paint(labels, 390).drawn;
  // 12 pixels to the east: every name still in view is the same name, 12 pixels to the west.
  const [x0] = project(cameraOf(view, 390, 600), here(0, 0)[0], here(0, 0)[1]);
  const east = paint(labels, 390, (12 / (512 * 2 ** view.zoom)) * 360).drawn;
  const [x1] = project(
    cameraOf({ ...view, lon: view.lon + (12 / (512 * 2 ** view.zoom)) * 360 }, 390, 600),
    here(0, 0)[0],
    here(0, 0)[1],
  );
  expect(x0 - x1).toBeCloseTo(12, 0);
  const shared = first.filter((a) => east.some((b) => b.text === a.text));
  expect(shared.length).toBeGreaterThanOrEqual(first.length - 2);
  expect(east.length).toBeGreaterThan(0);
});

test("the most important name wins its square", () => {
  const [x, y] = here(0, 0);
  const labels = new Labels();
  labels.setLabels([
    { text: "Small", x: x + 10, y, kind: "quarter", rank: 3 },
    { text: "Big", x, y, kind: "quarter", rank: 1 },
  ]);
  expect(paint(labels, 390).drawn.map((d) => d.text)).toEqual(["Big"]);
});
