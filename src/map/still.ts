import { emptiness } from "./empty.ts";
import { LINE_KINDS, WORLD } from "../core/types.ts";
import type { Need, Network, Reach, Streets } from "../core/types.ts";
import { holding, viewFor, wayView, withView, type Frame } from "./framing.ts";
import type { Insets } from "./host.ts";
import type { CityMap, MapStats, Tap } from "./index.ts";
import type { Box } from "./labels.ts";
import { knownNames, knownPlaces } from "./known.ts";
import { coveredBy, furnish, paintOverlay, type Choice } from "./paint.ts";
import { widthAt, type MapTheme } from "./theme.ts";
import { walkMetres } from "./stage.ts";
import {
  cameraOf,
  latOfY,
  lonOfX,
  project,
  pxPerUnit,
  unproject,
  type Bounds,
  type Camera,
  type View,
} from "./view.ts";
import { boundsOf } from "./geometry.ts";

/** True when this browser can draw the moving map. */
export function hasWebGL2(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

type Tier = "quiet" | "unsure" | "lit";

/** How much of a street's ink shows when it is thinner than the least line the card can draw. */
const ink = (theme: MapTheme, tier: Tier, width: number) => {
  const t = theme[tier];
  return 1 + (Math.min(1, (width / t.floorPx) * t.boost) - 1) * t.thinFade;
};

/** Which tier each stretch of a line is in at this reach: within the walk of an open toilet, of an unsure one, or neither. */
function tierOf(
  open: [number, number],
  unsure: [number, number],
  metres: number,
  at: number,
  radius: number,
): Tier {
  if (Math.min(open[0] + at, open[1] + metres - at) <= radius) return "lit";
  if (Math.min(unsure[0] + at, unsure[1] + metres - at) <= radius) return "unsure";
  return "quiet";
}

/** The streets and ground of a city, drawn flat on a 2D canvas: for browsers without WebGL 2, and nothing more. */
export function drawCity(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  theme: MapTheme,
  streets: Streets,
  network: Network,
  reach: Reach | undefined,
  need: Need,
) {
  const { width, height } = cam;
  ctx.fillStyle = theme.ground.sea;
  ctx.fillRect(0, 0, width, height);
  const fill = (kind: "land" | "green" | "water") => {
    ctx.fillStyle = theme.ground[kind];
    ctx.beginPath();
    for (const shape of streets.ground) {
      if (shape.kind !== kind) continue;
      for (const ring of shape.rings)
        for (let i = 0; i < ring.length; i += 2) {
          const [x, y] = project(cam, ring[i]!, ring[i + 1]!);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
    }
    ctx.fill("evenodd");
  };
  fill("land");
  fill("green");

  const { lines } = network;
  const radius = walkMetres(need) * 10;
  const paths = new Map<string, Path2D>();
  const path = (tier: Tier, kind: number) => {
    const key = `${tier}/${kind}`;
    let p = paths.get(key);
    if (!p) paths.set(key, (p = new Path2D()));
    return p;
  };
  const margin = 20;
  for (let i = 0; i < lines.a.length; i++) {
    const kind = lines.kind[i]!;
    if (cam.zoom < theme.reveal[LINE_KINDS[kind]!]) continue;
    const from = lines.first[i]!;
    const to = lines.first[i + 1]!;
    const a = lines.a[i]!;
    const b = lines.b[i]!;
    const open: [number, number] = reach
      ? [reach.open[a]!, reach.open[b]!]
      : [65535, 65535];
    const unsure: [number, number] = reach
      ? [reach.unsure[a]!, reach.unsure[b]!]
      : [65535, 65535];
    const metres = lines.metres[i]! * 10;
    let drawn = 0;
    for (let k = from + 1; k < to; k++)
      drawn += Math.hypot(lines.x[k]! - lines.x[k - 1]!, lines.y[k]! - lines.y[k - 1]!);
    let along = 0;
    let [px, py] = project(cam, lines.x[from]!, lines.y[from]!);
    for (let k = from + 1; k < to; k++) {
      const [qx, qy] = project(cam, lines.x[k]!, lines.y[k]!);
      const step =
        (Math.hypot(lines.x[k]! - lines.x[k - 1]!, lines.y[k]! - lines.y[k - 1]!) /
          (drawn || 1)) *
        metres;
      const visible =
        Math.max(px, qx) > -margin &&
        Math.min(px, qx) < width + margin &&
        Math.max(py, qy) > -margin &&
        Math.min(py, qy) < height + margin;
      if (visible) {
        const tier = tierOf(open, unsure, metres, along + step / 2, radius);
        const p = path(tier, kind);
        p.moveTo(px, py);
        p.lineTo(qx, qy);
      }
      along += step;
      px = qx;
      py = qy;
    }
  }

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  fill("water");
  for (const tier of ["quiet", "unsure", "lit"] as const) {
    const t = theme[tier];
    ctx.strokeStyle = t.color;
    ctx.setLineDash(tier === "unsure" ? [theme.unsure.dashPx, theme.unsure.gapPx] : []);
    for (const [key, p] of paths) {
      const [name, kind] = key.split("/") as [Tier, string];
      if (name !== tier) continue;
      const w = widthAt(theme.widths[LINE_KINDS[Number(kind)]!], cam.zoom) * t.scale;
      const clamped = tier === "unsure" ? Math.min(w, theme.unsure.maxPx) : w;
      ctx.lineWidth = Math.max(
        clamped,
        t.floorPx,
        t.floorDevicePx / (window.devicePixelRatio || 1),
      );
      ctx.globalAlpha = ink(theme, tier, clamped);
      ctx.stroke(p);
    }
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

/**
 * The map without WebGL 2: a plain picture of the city on a canvas, drawn again when the
 * hour, the minutes or the view change. It does not move under a finger, but a tap still
 * chooses a corner and a toilet.
 */
export function createStill(element: HTMLElement, theme: MapTheme): CityMap {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  canvas.setAttribute("aria-hidden", "true");
  element.appendChild(canvas);
  const ctx = canvas.getContext("2d")!;
  const furniture = furnish();
  let chrome: Box[] = [];
  const taps = new Set<(tap: Tap) => void>();
  const watch = emptiness();
  let streets: Streets | undefined;
  let network: Network | undefined;
  let reach: Reach | undefined;
  let need: Need | undefined;
  let look = theme;
  let insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  let view: View = { lon: 0, lat: 0, zoom: 1 };
  let bounds: Bounds | undefined;
  let queued = 0;

  const frame = (): Frame => ({
    width: element.clientWidth,
    height: element.clientHeight,
    insets,
  });

  const paint = (
    target: CanvasRenderingContext2D,
    cam: Camera,
    choice: Choice,
    screen = false,
  ) => {
    if (!streets || !network || !need) return;
    drawCity(target, cam, look, streets, network, reach, need);
    const clear = screen ? [...chrome, ...coveredBy(cam.width, cam.height, insets)] : [];
    paintOverlay(target, cam, { ...furniture, choice, clear }, look);
    watch.look(furniture.marks, cam, need, insets);
  };

  /** The camera of the view: its middle is the middle of the part nothing covers, as on the moving map. */
  const camera = (width: number, height: number, from = view): Camera => {
    const cam = cameraOf(from, width, height);
    const scale = pxPerUnit(cam.zoom);
    return {
      ...cam,
      cx: cam.cx - (insets.left - insets.right) / 2 / scale,
      cy: cam.cy - (insets.top - insets.bottom) / 2 / scale,
    };
  };

  const draw = () => {
    queued = 0;
    const dpr = window.devicePixelRatio || 1;
    const { width, height } = frame();
    if (width === 0 || height === 0) return;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(ctx, camera(width, height), furniture.choice, true);
    element.dataset.drawn = "";
  };
  const later = () => {
    if (!queued) queued = requestAnimationFrame(draw);
  };
  const resize = new ResizeObserver(later);
  resize.observe(element);

  const go = (next: View) => {
    view = next;
    later();
  };

  const labelFont = document.fonts
    .load(`500 12px ${theme.labels.font}`)
    .then(() => {
      furniture.labels.invalidate();
      furniture.streets.invalidate();
      later();
    })
    .catch(() => undefined);

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const cam = camera(rect.width, rect.height);
    const [x, y] = unproject(cam, px, py);
    const toilet = furniture.marks.hit(look, cam, px, py);
    for (const handler of taps) handler({ x, y, toilet });
  });

  return {
    live: false,
    ready: labelFont,
    // a half-drawn city on a picture that does not move is not worth a draw; the whole city comes soon
    setCoarse() {},
    setCity(next, net, open) {
      streets = next;
      network = net;
      reach = undefined;
      bounds = boundsOf(net.joints.x, net.joints.y);
      furniture.marks.setToilets(net.toilets);
      furniture.streets.setCity(net, next.names, later);
      furniture.labels.setLabels(next.labels);
      void knownPlaces(next.city)
        .then((places) => {
          if (streets !== next) return;
          furniture.labels.setLabels([
            ...knownNames(places, next.labels, next.spots),
            ...next.labels,
          ]);
          later();
        })
        .catch(() => undefined);
      furniture.choice = {};
      go(viewFor(open ?? bounds, frame(), open ? 0 : 24));
    },
    show(next, wanted) {
      reach = next;
      need = wanted;
      furniture.marks.setStates(next.states);
      furniture.streets.begin();
      later();
    },
    setTheme(next) {
      look = next;
      later();
    },
    choose(choice = {}) {
      furniture.choice = choice;
      later();
    },
    onEmpty: watch.on,
    onStill: () => () => undefined,
    onTap(handler) {
      taps.add(handler);
      return () => taps.delete(handler);
    },
    flyTo(x, y, zoom) {
      go({ lon: lonOfX(x / WORLD), lat: latOfY(y / WORLD), zoom: zoom ?? view.zoom });
    },
    setInsets(next) {
      insets = next;
      later();
    },
    keepClear(boxes) {
      chrome = boxes;
      later();
    },
    fit(box, padding = 24) {
      const b = box ?? bounds;
      if (b) go(viewFor(b, frame(), padding));
    },
    showWithView(toilet) {
      const at = furniture.marks.at(toilet);
      if (at)
        go(
          viewFor(
            withView(camera(frame().width, frame().height), frame(), at),
            frame(),
            48,
          ),
        );
    },
    showOpen() {
      const ones = furniture.marks.openOnes();
      if (ones.length) go(viewFor(holding(ones, 300), frame(), 56));
    },
    showWay(points, way) {
      const next = wayView(camera(frame().width, frame().height), frame(), points, way);
      if (next) go(next);
    },
    picture(width, height, shown) {
      const out = document.createElement("canvas");
      out.width = width;
      out.height = height;
      paint(out.getContext("2d")!, cameraOf(shown, width, height), {});
      return out;
    },
    stats(): MapStats {
      return { gpuBytes: 0, uploaded: 0, pieces: 0 };
    },
    destroy() {
      cancelAnimationFrame(queued);
      resize.disconnect();
      taps.clear();
      canvas.remove();
    },
  };
}
