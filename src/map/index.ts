import "./worker.ts";
import { Map as MapLibreMap, type CustomLayerInterface } from "maplibre-gl";
import type { Need, Network, Reach, Streets } from "../core/types.ts";
import { WORLD } from "../core/types.ts";
import { Labels } from "./labels.ts";
import { Marks } from "./marks.ts";
import { paintOverlay, type Choice, type Furniture } from "./paint.ts";
import { Renderer } from "./renderer.ts";
import { Stage } from "./stage.ts";
import type { MapTheme } from "./theme.ts";
import {
  cameraOf,
  fitView,
  latOfY,
  lonOfX,
  unproject,
  type Bounds,
  type Camera,
  type View,
} from "./view.ts";

export type { MapTheme } from "./theme.ts";
export type { Choice } from "./paint.ts";
export type { Bounds, View } from "./view.ts";
export { day, dusk } from "./themes.ts";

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

/** Pixels at each edge of the map that something else covers. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface CityMap {
  /** Resolves when the label font is loaded. Pictures taken before that use a plain font. */
  ready: Promise<void>;
  setCity(streets: Streets, network: Network): void;
  show(reach: Reach, need: Need): void;
  /** Moves to another theme over `ms` milliseconds. */
  setTheme(theme: MapTheme, ms: number): void;
  /** The way to a door, the corner somebody chose, the toilet selected. Call with nothing to clear. */
  choose(choice?: Choice): void;
  onTap(handler: (tap: Tap) => void): () => void;
  flyTo(x: number, y: number, zoom?: number): void;
  /** Tells the map what covers its edges, so that fit and flyTo aim at what can be seen. */
  setInsets(insets: Insets): void;
  /** Shows these bounds (world units), or the whole city. */
  fit(bounds?: Bounds, padding?: number): void;
  /** The map as it is now, on a canvas of any size the card allows. */
  picture(width: number, height: number, view: View): HTMLCanvasElement;
  stats(): MapStats;
  destroy(): void;
}

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

class Layer implements CustomLayerInterface {
  readonly id = "city";
  readonly type = "custom" as const;
  readonly renderingMode = "2d" as const;
  renderer: Renderer | undefined;
  uploaded = 0;
  private gl: WebGL2RenderingContext | undefined;
  private map: MapLibreMap | undefined;

  private readonly stage: Stage;

  constructor(stage: Stage) {
    this.stage = stage;
  }

  onAdd(map: MapLibreMap, gl: WebGL2RenderingContext) {
    this.map = map;
    this.gl = gl;
    this.build();
  }

  onRemove() {
    this.drop();
  }

  /** The context is gone: its buffers went with it. */
  lose() {
    this.renderer = undefined;
  }

  /** Puts the city, and the reach shown, on the card. Also how a lost context comes back. */
  build() {
    this.drop();
    const { gl } = this;
    const geometry = this.stage.geometry;
    if (!gl || !geometry) return;
    this.renderer = new Renderer(gl, geometry);
    const reach = this.stage.reach;
    if (reach) this.renderer.setReach(reach.open, reach.unsure, false);
  }

  private drop() {
    this.uploaded += this.renderer?.takeUploaded() ?? 0;
    this.renderer?.dispose();
    this.renderer = undefined;
  }

  render(gl: WebGL2RenderingContext) {
    const { renderer, map } = this;
    if (!renderer || !map) return;
    const now = performance.now();
    const canvas = map.getCanvas();
    const dpr = gl.drawingBufferWidth / canvas.clientWidth;
    const middle = map.unproject([canvas.clientWidth / 2, canvas.clientHeight / 2]);
    const cam = cameraOf(
      { lon: middle.lng, lat: middle.lat, zoom: map.getZoom() },
      canvas.clientWidth,
      canvas.clientHeight,
    );
    renderer.draw(
      this.stage.frame(cam, dpr, now, gl.drawingBufferWidth, gl.drawingBufferHeight),
    );
    if (this.stage.moving(now)) map.triggerRepaint();
  }
}

export function create(element: HTMLElement, theme: MapTheme): CityMap {
  const stage = new Stage(theme);
  const layer = new Layer(stage);
  const furniture: Furniture = { labels: new Labels(), marks: new Marks(), choice: {} };
  const taps = new Set<(tap: Tap) => void>();
  let toilets: Network["toilets"] = [];
  let insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

  /** The view that shows `box` in the part of the map nothing covers. */
  const viewOf = (box: Bounds, pad: number): View =>
    fitView(
      box,
      Math.max(1, element.clientWidth - insets.left - insets.right),
      Math.max(1, element.clientHeight - insets.top - insets.bottom),
      pad,
    );

  const map = new MapLibreMap({
    container: element,
    style: { version: 8, sources: {}, layers: [] },
    center: [0, 0],
    zoom: 1,
    maxZoom: 20.5,
    renderWorldCopies: false,
    attributionControl: false,
    dragRotate: false,
    pitchWithRotate: false,
    maxPitch: 0,
    fadeDuration: 0,
    canvasContextAttributes: { antialias: true },
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.once("load", () => map.addLayer(layer));
  // MapLibre drops custom layers with the context; ours is put back and filled again from what the stage holds.
  map.on("webglcontextlost", () => layer.lose());
  const restore = () => {
    if (map.getLayer(layer.id)) return;
    if (map.isStyleLoaded()) map.addLayer(layer);
    else map.once("styledata", restore);
  };
  map.on("webglcontextrestored", restore);

  const overlay = document.createElement("canvas");
  overlay.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  overlay.setAttribute("aria-hidden", "true");
  element.appendChild(overlay);
  const ctx = overlay.getContext("2d")!;

  const camera = (): Camera => {
    const canvas = map.getCanvas();
    const c = map.unproject([canvas.clientWidth / 2, canvas.clientHeight / 2]);
    return cameraOf(
      { lon: c.lng, lat: c.lat, zoom: map.getZoom() },
      canvas.clientWidth,
      canvas.clientHeight,
    );
  };

  const paint = () => {
    const cam = camera();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(cam.width * dpr);
    const h = Math.round(cam.height * dpr);
    if (overlay.width !== w || overlay.height !== h) {
      overlay.width = w;
      overlay.height = h;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cam.width, cam.height);
    paintOverlay(ctx, cam, furniture, stage.theme.at(performance.now()));
  };
  map.on("render", paint);

  map.on("click", (e: { point: { x: number; y: number } }) => {
    const cam = camera();
    const [x, y] = unproject(cam, e.point.x, e.point.y);
    const toilet = furniture.marks.hit(
      stage.theme.at(performance.now()),
      cam,
      e.point.x,
      e.point.y,
    );
    for (const handler of taps) handler({ x, y, toilet });
  });

  const font = new FontFace(
    "Schibsted Grotesk",
    `url(${import.meta.env.BASE_URL}fonts/schibsted.woff2)`,
    { weight: "400 700" },
  );
  const ready = font
    .load()
    .then((face) => {
      document.fonts.add(face);
      furniture.labels.invalidate();
      map.triggerRepaint();
    })
    .catch(() => undefined);

  const bounds = (): Bounds | undefined => stage.geometry?.bounds;

  const api: CityMap = {
    ready,

    setCity(streets, network) {
      stage.setCity(streets, network);
      toilets = network.toilets;
      furniture.marks.setToilets(toilets);
      furniture.labels.setLabels(streets.labels);
      furniture.choice = {};
      layer.build();
      const b = bounds()!;
      const view = viewOf(b, 24);
      map.setMinZoom(Math.max(0, view.zoom - 1));
      map.jumpTo({ center: [view.lon, view.lat], zoom: view.zoom });
    },

    show(reach, need) {
      const fresh = stage.show(
        reach,
        need,
        performance.now(),
        reduced() ? 0 : stage.theme.target.crossover.ms,
        stage.theme.target.crossover.ease,
      );
      layer.renderer?.setReach(reach.open, reach.unsure, !fresh);
      furniture.marks.setStates(reach.states);
      map.triggerRepaint();
    },

    setTheme(next, ms) {
      stage.theme.go(next, performance.now(), reduced() ? 0 : ms);
      map.triggerRepaint();
    },

    choose(choice = {}) {
      furniture.choice = choice;
      map.triggerRepaint();
    },

    onTap(handler) {
      taps.add(handler);
      return () => taps.delete(handler);
    },

    flyTo(x, y, zoom) {
      const options = {
        center: [lonOfX(x / WORLD), latOfY(y / WORLD)] as [number, number],
        zoom: zoom ?? map.getZoom(),
      };
      if (reduced()) map.jumpTo(options);
      else map.flyTo({ ...options, essential: false });
    },

    setInsets(next) {
      insets = next;
      map.setPadding(next);
    },

    fit(box, padding = 24) {
      const b = box ?? bounds();
      if (!b) return;
      const view = viewOf(b, padding);
      const options = {
        center: [view.lon, view.lat] as [number, number],
        zoom: view.zoom,
      };
      if (reduced()) map.jumpTo(options);
      else map.easeTo({ ...options, duration: 600 });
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
      const renderer = new Renderer(gl, geometry);
      const reach = stage.reach;
      if (reach) renderer.setReach(reach.open, reach.unsure, false);
      const cam = cameraOf(view, width, height);
      renderer.draw(stage.frame(cam, 1, Infinity, width, height));
      const out = document.createElement("canvas");
      out.width = width;
      out.height = height;
      const c = out.getContext("2d")!;
      c.drawImage(glCanvas, 0, 0);
      paintOverlay(c, cam, furniture, stage.theme.target);
      renderer.dispose();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return out;
    },

    stats() {
      const renderer = layer.renderer;
      const uploaded = layer.uploaded + (renderer?.takeUploaded() ?? 0);
      layer.uploaded = 0;
      return {
        gpuBytes: renderer?.memory ?? 0,
        uploaded,
        pieces: stage.geometry?.count ?? 0,
      };
    },

    destroy() {
      taps.clear();
      map.remove();
      overlay.remove();
    },
  };
  return api;
}
