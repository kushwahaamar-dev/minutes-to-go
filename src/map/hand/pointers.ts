import type { Point } from "./camera.ts";
import { release, type Sample } from "./glide.ts";

/** What the fingers ask of the map. Positions are CSS pixels from the top left of the canvas. */
export interface Fingers {
  /** A finger came down: whatever the map was doing stops. */
  grab(): void;
  /** Fingers that were at `from` are at `to`: one or two of them. */
  move(from: readonly Point[], to: readonly Point[]): void;
  /** The fingers are up; `speed` is in pixels per millisecond, null when they were at rest. */
  let(speed: Point | null): void;
  tap(at: Point): void;
  /** Two quick taps with one finger. */
  zoomIn(at: Point): void;
  /** One tap with two fingers. */
  zoomOut(at: Point): void;
  /** One finger that came down just after a tap and moves: `dy` pixels down since the last call. */
  zoomBy(dy: number, at: Point): void;
}

/** A tap stays within this many pixels, and lasts at most this many milliseconds. */
export const TAP_SLOP = 10;
export const TAP_MS = 350;
/** After a tap by touch, a second one this soon and this near makes a double tap. */
export const DOUBLE_MS = 230;
const DOUBLE_NEAR = 30;
const PAIR_MS = 250;
/** A finger moves the map from the first few pixels on; it does not wait for the tap slop. */
const DRAG_SLOP = 3;

/** Positions are kept in client pixels, so that a canvas that moves under a finger cannot jump the map. */
interface Finger {
  from: Point;
  seen: Point;
  at: Point;
}

const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const centre = (fs: Finger[]): Point => [
  fs.reduce((n, f) => n + f.at[0], 0) / fs.length,
  fs.reduce((n, f) => n + f.at[1], 0) / fs.length,
];

/** Turns pointer events into the few things a map understands. */
export class Pointers {
  private down = new Map<number, Finger>();
  private samples: Sample[] = [];
  private began = 0;
  private still = true;
  private pair = false;
  private pairDone = false;
  private moving = false;
  private second = false;
  private zooming = false;
  private waiting: { at: Point; timer: number } | null = null;
  private box = new DOMRect();
  private listeners: [string, (e: PointerEvent) => void][] = [
    ["pointerdown", (e) => this.onDown(e)],
    ["pointermove", (e) => this.onMove(e)],
    ["pointerup", (e) => this.onUp(e)],
    ["pointercancel", (e) => this.onCancel(e)],
  ];

  private element: HTMLElement;
  private fingers: Fingers;

  constructor(element: HTMLElement, fingers: Fingers) {
    this.element = element;
    this.fingers = fingers;
    for (const [type, fn] of this.listeners)
      element.addEventListener(type, fn as EventListener);
    document.addEventListener("visibilitychange", this.onHidden);
  }

  destroy() {
    for (const [type, fn] of this.listeners)
      this.element.removeEventListener(type, fn as EventListener);
    document.removeEventListener("visibilitychange", this.onHidden);
    if (this.waiting) clearTimeout(this.waiting.timer);
    this.waiting = null;
    this.down.clear();
  }

  /** Fingers on the glass right now. */
  get held() {
    return this.down.size;
  }

  private local = ([x, y]: Point): Point => [x - this.box.left, y - this.box.top];
  private measure() {
    this.box = this.element.getBoundingClientRect();
  }

  private rebase() {
    for (const f of this.down.values()) f.seen = f.at;
  }

  private onDown(e: PointerEvent) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (this.down.has(e.pointerId) || this.down.size >= 2) return;
    this.measure();
    const at: Point = [e.clientX, e.clientY];
    try {
      this.element.setPointerCapture(e.pointerId);
    } catch {
      // the pointer was already gone
    }
    this.fingers.grab();
    if (this.down.size === 0) {
      this.began = e.timeStamp;
      this.still = true;
      this.pair = false;
      this.pairDone = false;
      this.moving = false;
      this.zooming = false;
      this.samples = [];
      this.second = this.waiting !== null && dist(this.waiting.at, at) <= DOUBLE_NEAR;
      if (this.second) clearTimeout(this.waiting!.timer);
      else this.flush();
    } else {
      this.pair = true;
      this.second = false;
      this.flush();
      this.began = e.timeStamp;
      this.rebase();
      this.samples = [];
    }
    this.down.set(e.pointerId, { from: at, seen: at, at });
  }

  private onMove(e: PointerEvent) {
    const f = this.down.get(e.pointerId);
    if (!f) return;
    this.measure();
    f.at = [e.clientX, e.clientY];
    if (dist(f.at, f.from) > TAP_SLOP) this.still = false;
    const all = [...this.down.values()];
    if (!this.moving) {
      if (all.length < 2 && dist(f.at, f.from) <= DRAG_SLOP) return;
      this.moving = true;
    }
    if (this.second && all.length === 1) {
      this.zooming = true;
      this.waiting = null;
      this.fingers.zoomBy(f.at[1] - f.seen[1], this.local(f.from));
    } else {
      this.fingers.move(
        all.map((g) => this.local(g.seen)),
        all.map((g) => this.local(g.at)),
      );
      const [x, y] = centre(all);
      this.samples.push({ t: e.timeStamp, x, y });
      if (this.samples.length > 12) this.samples.shift();
    }
    this.rebase();
  }

  private onUp(e: PointerEvent) {
    const f = this.down.get(e.pointerId);
    if (!f) return;
    this.measure();
    f.at = [e.clientX, e.clientY];
    this.down.delete(e.pointerId);
    const other = [...this.down.values()][0];
    if (this.pair) {
      if (other && this.still && !this.pairDone && e.timeStamp - this.began <= PAIR_MS) {
        this.pairDone = true;
        this.fingers.zoomOut(this.local(centre([f, other])));
      }
      if (other) {
        this.samples = [];
        this.rebase();
      } else this.fingers.let(null);
      return;
    }
    const tapped = this.still && !this.zooming && e.timeStamp - this.began <= TAP_MS;
    if (tapped) {
      this.fingers.let(null);
      this.tapped(e.pointerType, this.local(f.at));
    } else {
      if (this.second && !this.zooming) this.flush();
      this.fingers.let(this.zooming ? null : release(this.samples, e.timeStamp));
    }
    this.second = false;
  }

  private tapped(type: string, at: Point) {
    if (type !== "touch") {
      this.fingers.tap(at);
    } else if (this.second) {
      this.waiting = null;
      this.fingers.zoomIn(at);
    } else {
      this.waiting = {
        at: [at[0] + this.box.left, at[1] + this.box.top],
        timer: window.setTimeout(() => this.flush(), DOUBLE_MS),
      };
    }
  }

  /** Gives the tap that was waiting for a second one. */
  private flush() {
    const w = this.waiting;
    if (!w) return;
    clearTimeout(w.timer);
    this.waiting = null;
    this.fingers.tap(this.local(w.at));
  }

  private onCancel(e: PointerEvent) {
    if (!this.down.delete(e.pointerId)) return;
    this.still = false;
    this.samples = [];
    if (this.down.size > 0) return this.rebase();
    this.flush();
    this.second = false;
    this.fingers.let(null);
  }

  private onHidden = () => {
    if (!document.hidden) return;
    this.down.clear();
    this.flush();
    this.second = false;
    this.fingers.let(null);
  };
}
