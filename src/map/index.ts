import type { Need, Network, Reach, Streets } from "../core/types.ts";
import type { Coarse } from "../city/index.ts";
import { WORLD } from "../core/types.ts";
import { moveTo } from "./camera.ts";
import { holding, viewFor, wayView, withView, type Frame } from "./framing.ts";
import { coarseNetwork } from "./coarse.ts";
import { emptiness, type Nothing } from "./empty.ts";
import { createHost, type Insets } from "./host.ts";
import type { Box } from "./labels.ts";
import { knownNames } from "./known.ts";
import { coveredBy, furnish, paintOverlay, type Choice } from "./paint.ts";
import { Renderer } from "./renderer.ts";
import { Stage } from "./stage.ts";
import { createStill, hasWebGL2 } from "./still.ts";
import type { MapTheme } from "./theme.ts";
import {
  cameraOf,
  latOfY,
  lonOfX,
  unproject,
  type Bounds,
  type Camera,
  type View,
} from "./view.ts";

export type { MapTheme } from "./theme.ts";
export type { Insets } from "./host.ts";
export type { Box } from "./labels.ts";
export type { Nothing } from "./empty.ts";
export type { Choice } from "./paint.ts";
export type { Bounds, View } from "./view.ts";
export { day } from "./themes.ts";

export interface Tap {
  /** World position of the tap. */
  x: number;
  y: number;
  /** The toilet whose mark was tapped, an index into `Network.toilets`. */
  toilet: number | null;
}

export interface MapStats {
  /** Bytes the card holds for this city. */
  gpuBytes: number;
  /** Bytes sent since the last time stats were read. */
  uploaded: number;
  /** Street pieces drawn. */
  pieces: number;
}

export interface CityMap {
  /** False when this browser has no WebGL 2 and the map is a still picture that is drawn again when something changes. */
  live: boolean;
  /** Resolves when the label font is loaded. Pictures taken before that use a plain font. */
  ready: Promise<void>;
  /** The rough city, drawn at once from the first part of the file and looking at `box`. The whole city replaces it without moving the camera. */
  setCoarse(coarse: Coarse, box: Bounds, padding?: number): void;
  /** Opens on `open` (world units) when given, on the whole city otherwise. */
  setCity(streets: Streets, network: Network, open?: Bounds): void;
  show(reach: Reach, need: Need): void;
  /** Moves to another theme over `ms` milliseconds. */
  setTheme(theme: MapTheme, ms: number): void;
  /** The way to a door, the corner somebody chose, the toilet selected. Call with nothing to clear. */
  choose(choice?: Choice): void;
  onTap(handler: (tap: Tap) => void): () => void;
  /** Called with what there is to say when nothing in view is within reach of a toilet listed as open, and with null when something is. */
  onEmpty(handler: (nothing: Nothing | null) => void): () => void;
  /** Shows this toilet together with the view there is now, so that the way back is in sight. */
  showWithView(toilet: number): void;
  /** Shows every toilet listed as open in the city. */
  showOpen(): void;
  flyTo(x: number, y: number, zoom?: number): void;
  /** Tells the map what covers its edges, so that fit and flyTo aim at what can be seen. */
  setInsets(insets: Insets): void;
  /** Boxes over the map (the credit, the buttons, a line of words) in CSS pixels of the map: names are never drawn under them. */
  keepClear(boxes: Box[]): void;
  /** Shows these bounds (world units), or the whole city. */
  fit(bounds?: Bounds, padding?: number): void;
  /**
   * Brings the corner, the toilet and the way between them into the part of the map nothing covers, large
   * enough to follow (see `wayView`). `way` is false when there is only a place, not yet a way to it.
   * Does nothing when the map shows that already.
   */
  showWay(points: { x: number; y: number }[], way: boolean): void;
  /** The map as it is now, without the corner, on a canvas of any size the card allows. */
  picture(width: number, height: number, view: View): HTMLCanvasElement;
  stats(): MapStats;
  destroy(): void;
}

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The moving map, or a still picture of the city where WebGL 2 is not there. */
export function create(element: HTMLElement, theme: MapTheme): CityMap {
  return hasWebGL2() ? createLive(element, theme) : createStill(element, theme);
}

function createLive(element: HTMLElement, theme: MapTheme): CityMap {
  const stage = new Stage(theme);
  const furniture = furnish();
  let chrome: Box[] = [];
  const taps = new Set<(tap: Tap) => void>();
  const watch = emptiness();
  let wanted: Need | undefined;
  let insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  let card: WebGL2RenderingContext | undefined;
  let renderer: Renderer | undefined;
  let uploaded = 0;
  /** True while the camera was placed for the rough city and the whole city has not yet taken over. */
  let rough = false;

  const frame = (): Frame => ({
    width: element.clientWidth,
    height: element.clientHeight,
    insets,
  });

  /** Puts the city, and the reach shown, on the card. Also how a lost context comes back. */
  const build = () => {
    uploaded += renderer?.takeUploaded() ?? 0;
    renderer?.dispose();
    renderer = undefined;
    if (!card || !stage.geometry) return;
    renderer = new Renderer(card, stage.geometry);
    if (stage.reach) renderer.setReach(stage.reach.open, stage.reach.unsure, false);
  };

  const overlay = document.createElement("canvas");
  overlay.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  overlay.setAttribute("aria-hidden", "true");
  const ctx = overlay.getContext("2d")!;

  const paint = (cam: Camera, now: number) => {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(cam.width * dpr);
    const h = Math.round(cam.height * dpr);
    if (overlay.width !== w || overlay.height !== h) {
      overlay.width = w;
      overlay.height = h;
    }
    ctx.setTransform(w / cam.width, 0, 0, h / cam.height, 0, 0);
    ctx.clearRect(0, 0, cam.width, cam.height);
    furniture.clear = [...chrome, ...coveredBy(cam.width, cam.height, insets)];
    paintOverlay(ctx, cam, furniture, stage.theme.at(now));
    watch.look(furniture.marks, cam, wanted, insets);
  };

  const host = createHost(element, {
    card(gl) {
      card = gl;
      build();
    },
    lost() {
      card = undefined;
      renderer = undefined;
    },
    // hasWebGL2 was true a moment ago, so this is a context that failed to open; the page stays blank
    unsupported() {},
    draw(gl, cam, dpr, now) {
      if (renderer) {
        renderer.draw(
          stage.frame(cam, dpr, now, gl.drawingBufferWidth, gl.drawingBufferHeight),
        );
        element.dataset.drawn = "";
      }
      paint(cam, now);
      return stage.moving(now);
    },
    tap(px, py) {
      const cam = host.camera();
      const [x, y] = unproject(cam, px, py);
      const toilet = furniture.marks.hit(stage.theme.at(performance.now()), cam, px, py);
      for (const handler of taps) handler({ x, y, toilet });
    },
    // The keyboard picks the street in the middle, never a toilet that happens to stand there.
    pick(px, py) {
      const [x, y] = unproject(host.camera(), px, py);
      for (const handler of taps) handler({ x, y, toilet: null });
    },
  });
  element.appendChild(overlay);

  /**
   * The page declares the typeface in two files, by the letters each holds. Asking for the letters
   * of the names about to be drawn loads the second one only when some name needs it.
   */
  const loadNames = (text = "") =>
    document.fonts
      .load('500 12px "Schibsted Grotesk"', text)
      .then(() => {
        furniture.labels.invalidate();
        furniture.streets.invalidate();
        host.redraw();
      })
      .catch(() => undefined);
  const ready = loadNames();
  const namesOf = (labels: { text: string }[]) => labels.map((l) => l.text).join("");

  const bounds = (): Bounds | undefined => stage.geometry?.bounds;

  const api: CityMap = {
    live: true,
    ready,

    setCoarse(coarse, box, padding = 24) {
      stage.setCity(coarse.ground, coarseNetwork(coarse));
      furniture.marks.setToilets([]);
      furniture.streets.clear();
      furniture.labels.setLabels(coarse.labels);
      void loadNames(namesOf(coarse.labels));
      furniture.choice = {};
      build();
      host.setMinZoom(Math.max(0, viewFor(bounds()!, frame(), 24).zoom - 1));
      host.setBounds(bounds()!);
      host.jump(viewFor(box, frame(), padding));
      rough = true;
    },

    setCity(streets, network, open) {
      stage.setCity(streets.ground, network);
      furniture.marks.setToilets(network.toilets);
      const labels = [
        ...knownNames(streets.city, streets.labels, streets.spots),
        ...streets.labels,
      ];
      furniture.labels.setLabels(labels);
      furniture.streets.setCity(network, streets.names, () => host.redraw());
      void loadNames(namesOf(labels));
      furniture.choice = {};
      build();
      host.setMinZoom(Math.max(0, viewFor(bounds()!, frame(), 24).zoom - 1));
      host.setBounds(bounds()!);
      if (!rough) host.jump(viewFor(open ?? bounds()!, frame(), open ? 0 : 24));
      rough = false;
    },

    show(reach, need) {
      wanted = need;
      const fresh = stage.show(
        reach,
        need,
        performance.now(),
        reduced() ? 0 : stage.theme.target.crossover.ms,
        stage.theme.target.crossover.ease,
      );
      renderer?.setReach(reach.open, reach.unsure, !fresh);
      furniture.marks.setStates(reach.states);
      host.redraw();
    },

    setTheme(next, ms) {
      stage.theme.go(next, performance.now(), reduced() ? 0 : ms);
      host.redraw();
    },

    choose(choice = {}) {
      furniture.choice = choice;
      host.redraw();
    },

    onTap(handler) {
      taps.add(handler);
      return () => taps.delete(handler);
    },

    onEmpty: watch.on,

    flyTo(x, y, zoom) {
      const view = {
        lon: lonOfX(x / WORLD),
        lat: latOfY(y / WORLD),
        zoom: zoom ?? host.camera().zoom,
      };
      moveTo(host, view, reduced());
    },

    setInsets(next) {
      insets = next;
      host.setInsets(next);
    },

    keepClear(boxes) {
      chrome = boxes;
      host.redraw();
    },

    fit(box, padding = 24) {
      const b = box ?? bounds();
      if (!b) return;
      moveTo(host, viewFor(b, frame(), padding), reduced());
    },

    showWithView(toilet) {
      const at = furniture.marks.at(toilet);
      if (!at) return;
      moveTo(host, viewFor(withView(host.camera(), frame(), at), frame(), 48), reduced());
    },

    showOpen() {
      const ones = furniture.marks.openOnes();
      if (ones.length) moveTo(host, viewFor(holding(ones, 300), frame(), 56), reduced());
    },

    showWay(points, way) {
      const view = wayView(host.camera(), frame(), points, way);
      if (view) moveTo(host, view, reduced());
    },

    picture(width, height, view) {
      const geometry = stage.geometry;
      if (!geometry) throw new Error("setCity first");
      const glCanvas = document.createElement("canvas");
      glCanvas.width = width;
      glCanvas.height = height;
      const gl = glCanvas.getContext("webgl2", {
        antialias: true,
        preserveDrawingBuffer: true,
      });
      if (!gl) throw new Error("no WebGL 2");
      if (
        width > gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) ||
        height > gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)
      )
        throw new RangeError(
          `a picture of ${width} x ${height} is more than this card can draw`,
        );
      const own = new Renderer(gl, geometry);
      const reach = stage.reach;
      if (reach) own.setReach(reach.open, reach.unsure, false);
      const cam = cameraOf(view, width, height);
      own.draw(stage.frame(cam, 1, Infinity, width, height));
      const out = document.createElement("canvas");
      out.width = width;
      out.height = height;
      const c = out.getContext("2d")!;
      c.drawImage(glCanvas, 0, 0);
      // a picture never carries the corner or the way the visitor chose
      paintOverlay(c, cam, { ...furniture, choice: {}, clear: [] }, stage.theme.target);
      own.dispose();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return out;
    },

    stats() {
      const sent = uploaded + (renderer?.takeUploaded() ?? 0);
      uploaded = 0;
      return {
        gpuBytes: renderer?.memory ?? 0,
        uploaded: sent,
        pieces: stage.geometry?.count ?? 0,
      };
    },

    destroy() {
      furniture.streets.clear();
      taps.clear();
      renderer?.dispose();
      host.destroy();
      overlay.remove();
    },
  };
  return api;
}
