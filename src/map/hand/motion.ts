import { scale, zoomAround, type Point, type Pose, type Size } from "./camera.ts";
import { glide } from "./glide.ts";
import { route, type Route } from "./route.ts";

/** What a motion needs to move the camera. */
export interface Mover {
  pose(): Pose;
  put(pose: Pose): void;
  size(): Size;
}

/** Something that moves the camera on its own until it has arrived or a finger stops it. */
export interface Motion {
  kind: "glide" | "go" | "wheel";
  /** Where it is going, when it goes somewhere. */
  to?: Pose;
  /** Moves `dt` milliseconds on, `now` being the time of the frame. False when it has arrived. */
  step(dt: number, now: number): boolean;
}

/** The map carries on after a finger let go at `v` pixels per millisecond. */
export function gliding(m: Mover, v: Point): Motion {
  let speed = v;
  return {
    kind: "glide",
    step(dt) {
      const g = glide(speed, dt);
      if (!g) return false;
      speed = g.v;
      const p = m.pose();
      const s = scale(p.z);
      m.put({ x: p.x - g.dx / s, y: p.y - g.dy / s, z: p.z });
      return true;
    },
  };
}

/** From where the camera is to `to` in `ms` milliseconds, `now` being when it starts. */
export function flying(
  m: Mover,
  to: Pose,
  ms: number,
  now: number,
  ease: (t: number) => number,
): Motion {
  const way: Route = route(m.pose(), to, m.size());
  return {
    kind: "go",
    to,
    step(_dt, at) {
      const t = Math.min(1, (at - now) / ms);
      m.put(t >= 1 ? to : way(ease(t)));
      return t < 1;
    },
  };
}

/** Milliseconds in which a step of the wheel has mostly happened. */
const WHEEL_EASE = 60;

/** The zoom a mouse wheel asked for, reached smoothly, with the ground under the cursor held. */
export class Zooming implements Motion {
  readonly kind = "wheel";
  private m: Mover;
  private target: number;
  private at: Point;

  constructor(m: Mover, at: Point) {
    this.m = m;
    this.target = m.pose().z;
    this.at = at;
  }

  add(dz: number, at: Point, range: readonly [number, number]) {
    this.target = Math.min(range[1], Math.max(range[0], this.target + dz));
    this.at = at;
  }

  step(dt: number) {
    const p = this.m.pose();
    const left = this.target - p.z;
    const arrived = Math.abs(left) < 1e-3;
    const z = arrived ? this.target : p.z + left * (1 - Math.exp(-dt / WHEEL_EASE));
    this.m.put(zoomAround(p, this.m.size(), this.at, z));
    return !arrived;
  }
}
