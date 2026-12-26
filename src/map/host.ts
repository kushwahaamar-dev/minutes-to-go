import "./worker.ts";
import { Map as MapLibreMap, type CustomLayerInterface } from "maplibre-gl";
import { cameraOf, type Camera, type View } from "./view.ts";

/** Pixels at each edge of the map that something else covers. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** What the map does when the host calls. */
export interface HostEvents {
  /** The card is there, for the first time or again: everything has to be sent to it. */
  card(gl: WebGL2RenderingContext): void;
  /** The card is gone, and all that was on it. */
  lost(): void;
  /** Draws one picture. True asks for the next one at once. */
  draw(gl: WebGL2RenderingContext, cam: Camera, dpr: number, now: number): boolean;
  /** A tap or click, in CSS pixels from the top left corner. */
  tap(px: number, py: number): void;
}

/** Owns the canvas, the camera and the hand on it. It draws nothing itself. */
export interface Host {
  camera(): Camera;
  jump(view: View): void;
  /** Moves to the view in `ms` milliseconds. */
  ease(view: View, ms: number): void;
  setMinZoom(zoom: number): void;
  /** What covers the edges. The middle of a view is the middle of what can be seen. */
  setInsets(insets: Insets): void;
  redraw(): void;
  destroy(): void;
}

export function createHost(element: HTMLElement, on: HostEvents): Host {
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

  const camera = (): Camera => {
    const canvas = map.getCanvas();
    const { clientWidth: w, clientHeight: h } = canvas;
    const c = map.unproject([w / 2, h / 2]);
    return cameraOf({ lon: c.lng, lat: c.lat, zoom: map.getZoom() }, w, h);
  };

  const layer: CustomLayerInterface = {
    id: "city",
    type: "custom",
    renderingMode: "2d",
    onAdd: (_map, gl) => on.card(gl as WebGL2RenderingContext),
    onRemove: () => on.lost(),
    render(gl) {
      const card = gl as WebGL2RenderingContext;
      const cam = camera();
      const dpr = card.drawingBufferWidth / cam.width;
      if (on.draw(card, cam, dpr, performance.now())) map.triggerRepaint();
    },
  };
  map.once("load", () => map.addLayer(layer));
  // MapLibre drops custom layers with the context; ours is put back and filled again.
  map.on("webglcontextlost", () => on.lost());
  const restore = () => {
    if (map.getLayer(layer.id)) return;
    if (map.isStyleLoaded()) map.addLayer(layer);
    else map.once("styledata", restore);
  };
  map.on("webglcontextrestored", restore);
  map.on("click", (e: { point: { x: number; y: number } }) =>
    on.tap(e.point.x, e.point.y),
  );

  const at = (view: View) => ({
    center: [view.lon, view.lat] as [number, number],
    zoom: view.zoom,
  });

  // Changing the padding is a jump in MapLibre and stops a move that is going on, so the padding goes
  // into every move, and a move under way is started again towards the same place with the new one.
  let padding: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  let heading: View | null = null;
  map.on("moveend", () => (heading = null));
  const easeTo = (view: View, ms: number) => {
    map.easeTo({ ...at(view), padding, duration: ms });
    heading = view;
  };

  return {
    camera,
    jump: (view) => void map.jumpTo({ ...at(view), padding }),
    ease: (view, ms) => easeTo(view, ms),
    setMinZoom: (zoom) => void map.setMinZoom(zoom),
    setInsets(insets) {
      padding = insets;
      if (heading) easeTo(heading, 300);
      else map.setPadding(insets);
    },
    redraw: () => map.triggerRepaint(),
    destroy: () => map.remove(),
  };
}
