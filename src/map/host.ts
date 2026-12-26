import { WORLD } from "../core/types.ts";
import {
  clampPose,
  follow,
  GIVE_PX,
  relax,
  scale,
  shown,
  zoomAround,
  type Limits,
  type Point,
  type Pose,
  type Size,
} from "./hand/camera.ts";
import { flying, gliding, Zooming, type Motion, type Mover } from "./hand/motion.ts";
import { Pointers, type Fingers } from "./hand/pointers.ts";
import { easeInOut, easeOut } from "./hand/route.ts";
import { Surface } from "./hand/surface.ts";
import { wheelZoom } from "./hand/wheel.ts";
import { mercatorX, mercatorY, type Bounds, type Camera, type View } from "./view.ts";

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
  /** There is no WebGL 2 here. The host never calls `card` or `draw`. */
  unsupported(): void;
  /** Draws one picture. True asks for the next one at once. */
  draw(gl: WebGL2RenderingContext, cam: Camera, dpr: number, now: number): boolean;
  /** A tap or click, in CSS pixels from the top left corner. */
  tap(px: number, py: number): void;
  /** The key that picks: the middle of what can be seen, in the same pixels. */
  pick(px: number, py: number): void;
}

/** Owns the canvas, the camera and the hand on it. It draws nothing itself. */
export interface Host {
  camera(): Camera;
  jump(view: View): void;
  /** Moves to the view in `ms` milliseconds. */
  ease(view: View, ms: number): void;
  setMinZoom(zoom: number): void;
  /** The city, in world units: the middle of what is seen cannot leave it. */
  setBounds(bounds: Bounds): void;
  /** What covers the edges. The middle of a view is the middle of what can be seen. */
  setInsets(insets: Insets): void;
  redraw(): void;
  destroy(): void;
}

const MAX_ZOOM = 20.5;
/** How far a finger or a wheel may pull the camera past its limits: pixels, and zoom steps. */
const SLACK: Point = [2 * GIVE_PX, 1];
/** Milliseconds in which the camera comes back from past a limit, once nothing pulls. */
const RELAX = 90;
const QUIET = 120;
const KEY_PX = 100;
const KEY_MS = 250;
const TAP_ZOOM_MS = 250;
/** Zoom steps for each pixel of a double tap and drag. */
const DRAG_ZOOM = 0.01;

interface GestureEvent extends UIEvent {
  scale: number;
  clientX: number;
  clientY: number;
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function createHost(element: HTMLElement, on: HostEvents): Host {
  let pose: Pose = { x: 0.5, y: 0.5, z: 1 };
  const limits: Limits = { minZoom: 0, maxZoom: MAX_ZOOM, bounds: null, lift: [0, 0] };
  let motion: Motion | null = null;
  let asked = false;
  let frameId = 0;
  let before: number | null = null;
  let touched = -Infinity;

  const size = (): Size => ({ width: element.clientWidth, height: element.clientHeight });

  const camera = (): Camera => {
    const p = shown(pose, limits);
    return { cx: p.x, cy: p.y, zoom: p.z, ...size() };
  };

  const surface = Surface.open(element, {
    card: (gl) => on.card(gl),
    lost: () => on.lost(),
    resized: () => paint(performance.now()),
  });
  if (!surface) on.unsupported();
  else on.card(surface.gl);

  const mover: Mover = {
    pose: () => pose,
    put: (p) => void (pose = clampPose(p, limits, SLACK)),
    size,
  };
  const zoomRange = (): [number, number] => [
    limits.minZoom - SLACK[1],
    limits.maxZoom + SLACK[1],
  ];

  /** The camera for a view: its middle is the middle of the part nothing covers. */
  const poseOf = (view: View): Pose => {
    const s = scale(view.zoom);
    return clampPose(
      {
        x: mercatorX(view.lon) - limits.lift[0] / s,
        y: mercatorY(view.lat) - limits.lift[1] / s,
        z: view.zoom,
      },
      limits,
    );
  };
  const middle = (): Point => {
    const { width, height } = size();
    return [width / 2 + limits.lift[0], height / 2 + limits.lift[1]];
  };

  /** At most one picture for each frame the screen shows. */
  const request = () => {
    if (surface && !frameId) frameId = requestAnimationFrame(frame);
  };

  const paint = (now: number) => {
    if (!surface) return;
    const cam = camera();
    const dpr = surface.canvas.width / Math.max(1, cam.width);
    if (on.draw(surface.gl, cam, dpr, now)) asked = true;
  };

  const frame = (now: number) => {
    frameId = 0;
    const dt = before === null ? 16 : Math.min(now - before, 50);
    before = now;
    let more = asked;
    asked = false;
    if (motion && !motion.step(dt, now)) motion = null;
    if (motion) more = true;
    if (!pointers?.held && (!motion || motion.kind === "glide")) {
      const back = clampPose(pose, limits);
      const away =
        Math.abs(back.z - pose.z) > 1e-4 ||
        Math.hypot(back.x - pose.x, back.y - pose.y) * scale(pose.z) > 0.05;
      if (away) {
        more = true;
        if (now - touched > QUIET)
          pose = calm() ? back : relax(pose, limits, 1 - Math.exp(-dt / RELAX));
      }
    }
    paint(now);
    if (more || asked) request();
    else before = null;
  };

  /** The user moved the camera: whatever moved it before stops. */
  const steer = (next: Pose) => {
    touched = performance.now();
    motion = null;
    mover.put(next);
    request();
  };

  const goTo = (target: Pose, ms: number, ease: (t: number) => number) => {
    motion =
      calm() || ms <= 0 ? null : flying(mover, target, ms, performance.now(), ease);
    if (!motion) mover.put(target);
    request();
  };

  const zoomTo = (at: Point, z: number, ms: number) => {
    const target = clampPose(zoomAround(pose, size(), at, z), limits);
    goTo(target, ms, easeOut);
  };

  const fingers: Fingers = {
    grab() {
      touched = performance.now();
      motion = null;
      element.style.cursor = "grabbing";
    },
    move(from, to) {
      steer(follow(pose, size(), from, to, zoomRange()));
    },
    let(speed) {
      element.style.cursor = "grab";
      if (speed && !calm()) motion = gliding(mover, speed);
      request();
    },
    tap: (at) => on.tap(at[0], at[1]),
    zoomIn: (at) => zoomTo(at, pose.z + 1, TAP_ZOOM_MS),
    zoomOut: (at) => zoomTo(at, pose.z - 1, TAP_ZOOM_MS),
    zoomBy: (dy, at) => steer(zoomAround(pose, size(), at, pose.z + dy * DRAG_ZOOM)),
  };
  const pointers = surface ? new Pointers(element, fingers) : null;

  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    const box = element.getBoundingClientRect();
    const at: Point = [e.clientX - box.left, e.clientY - box.top];
    const { dz, steps } = wheelZoom(e);
    touched = performance.now();
    if (!(motion instanceof Zooming)) motion = null;
    if (steps && !calm()) {
      motion ??= new Zooming(mover, at);
      if (motion instanceof Zooming) motion.add(dz, at, zoomRange());
    } else {
      mover.put(zoomAround(pose, size(), at, pose.z + dz));
      if (motion instanceof Zooming) motion.add(dz, at, zoomRange());
    }
    request();
  };

  let pinchFrom = 0;
  const pinch = (e: Event) => {
    e.preventDefault();
    const g = e as GestureEvent;
    if (pointers?.held) return;
    const box = element.getBoundingClientRect();
    if (g.type === "gesturestart") {
      motion = null;
      pinchFrom = pose.z;
    } else if (g.type === "gesturechange") {
      const at: Point = [g.clientX - box.left, g.clientY - box.top];
      steer(zoomAround(pose, size(), at, pinchFrom + Math.log2(g.scale)));
    }
  };

  const KEYS: Record<string, [number, number, number]> = {
    ArrowLeft: [-KEY_PX, 0, 0],
    ArrowRight: [KEY_PX, 0, 0],
    ArrowUp: [0, -KEY_PX, 0],
    ArrowDown: [0, KEY_PX, 0],
    "+": [0, 0, 1],
    "=": [0, 0, 1],
    "-": [0, 0, -1],
    _: [0, 0, -1],
  };
  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Enter" && !e.repeat) {
      e.preventDefault();
      on.pick(...middle());
      return;
    }
    const step = KEYS[e.key];
    if (!step) return;
    e.preventDefault();
    const [dx, dy, dz] = step;
    const base = motion?.to ?? pose;
    const s = scale(base.z);
    const moved = { x: base.x + dx / s, y: base.y + dy / s, z: base.z };
    const target = dz ? zoomAround(moved, size(), middle(), base.z + dz) : moved;
    touched = performance.now();
    goTo(clampPose(target, limits), KEY_MS, easeOut);
  };

  /** After a tab was hidden the first frame has no time behind it. */
  const resume = () => {
    if (!document.hidden) before = null;
    request();
  };

  element.tabIndex = 0;
  element.setAttribute("role", "application");
  const style: [string, string][] = [
    ["touch-action", "none"],
    ["user-select", "none"],
    ["-webkit-user-select", "none"],
    ["-webkit-touch-callout", "none"],
    ["-webkit-tap-highlight-color", "transparent"],
    ["cursor", "grab"],
  ];
  for (const [name, value] of style) element.style.setProperty(name, value);
  const stop = new AbortController();
  const listen = <E extends Event>(type: string, fn: (e: E) => void) =>
    element.addEventListener(type, fn as EventListener, {
      passive: false,
      signal: stop.signal,
    });
  if (surface) {
    listen<WheelEvent>("wheel", wheel);
    for (const type of ["gesturestart", "gesturechange", "gestureend"])
      listen(type, pinch);
    listen<KeyboardEvent>("keydown", key);
    listen("contextmenu", (e) => e.preventDefault());
    document.addEventListener("visibilitychange", resume, { signal: stop.signal });
  }
  request();

  return {
    camera,
    jump(view) {
      motion = null;
      pose = poseOf(view);
      request();
    },
    ease(view, ms) {
      if (!pointers?.held) goTo(poseOf(view), ms, easeInOut);
    },
    setMinZoom(zoom) {
      limits.minZoom = zoom;
      request();
    },
    setBounds(b) {
      limits.bounds = {
        x0: b.x0 / WORLD,
        y0: b.y0 / WORLD,
        x1: b.x1 / WORLD,
        y1: b.y1 / WORLD,
      };
      request();
    },
    setInsets(i) {
      limits.lift = [(i.left - i.right) / 2, (i.top - i.bottom) / 2];
      request();
    },
    redraw: request,
    destroy() {
      stop.abort();
      pointers?.destroy();
      if (frameId) cancelAnimationFrame(frameId);
      surface?.destroy();
    },
  };
}
