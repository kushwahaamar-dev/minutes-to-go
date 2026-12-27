import type { Size } from "./camera.ts";
import { observeSize } from "../../app/observe.ts";

/** A phone gains nothing from more than three card pixels to a CSS pixel, nor a big screen from more than this many in all. */
const MOST_RATIO = 3;
const MOST_PIXELS = 16e6;

export interface SurfaceEvents {
  /** The card is back after it was lost: everything has to be sent to it again. */
  card(gl: WebGL2RenderingContext): void;
  lost(): void;
  /** The canvas changed size. It is empty until it is drawn on again. */
  resized(): void;
}

/** The canvas the map is drawn on, kept at the size of its element in whole card pixels. */
export class Surface {
  private observer: ResizeObserver;
  private stop = new AbortController();

  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  private element: HTMLElement;
  private on: SurfaceEvents;

  private constructor(
    element: HTMLElement,
    canvas: HTMLCanvasElement,
    gl: WebGL2RenderingContext,
    on: SurfaceEvents,
  ) {
    this.element = element;
    this.canvas = canvas;
    this.gl = gl;
    this.on = on;
    canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;display:block";
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      on.lost();
    });
    canvas.addEventListener("webglcontextrestored", () => {
      on.card(gl);
      on.resized();
    });
    this.observer = observeSize(() => this.fit(true));
    this.observer.observe(element);
    this.watchRatio();
    element.appendChild(canvas);
    this.fit(false);
  }

  /** The canvas with a card behind it, or null when this browser has no WebGL 2. */
  static open(element: HTMLElement, on: SurfaceEvents): Surface | null {
    const canvas = document.createElement("canvas");
    // transparent until the first picture, so that the sea of the page shows and not black
    const gl = canvas.getContext("webgl2", {
      antialias: true,
      powerPreference: "high-performance",
    });
    return gl ? new Surface(element, canvas, gl, on) : null;
  }

  /** The size in CSS pixels. */
  size(): Size {
    return { width: this.element.clientWidth, height: this.element.clientHeight };
  }

  private fit(announce: boolean) {
    const { width, height } = this.size();
    const wanted = Math.min(window.devicePixelRatio || 1, MOST_RATIO);
    const ratio = Math.min(wanted, Math.sqrt(MOST_PIXELS / Math.max(1, width * height)));
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w;
    this.canvas.height = h;
    if (announce) this.on.resized();
  }

  /** A page that moves to a screen with another pixel ratio keeps its CSS size, so nothing else would tell us. */
  private watchRatio() {
    window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(
      "change",
      () => {
        this.fit(true);
        this.watchRatio();
      },
      { once: true, signal: this.stop.signal },
    );
  }

  destroy() {
    this.observer.disconnect();
    this.stop.abort();
    this.canvas.remove();
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
