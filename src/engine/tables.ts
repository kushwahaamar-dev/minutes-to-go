import type { Network } from "../core/types.ts";
import type { Walker } from "./graph.ts";

/** Longest walk the engine plans for: 15 minutes at 1.2 m a second, in decimetres. */
export const MAX_DM = 10_800;

/**
 * For every toilet, the joints within `radius` of its door and the decimetres to each,
 * nearest first. The joints of toilet t are first[t] to first[t + 1] - 1.
 */
export interface Table {
  radius: number;
  first: Uint32Array;
  joint: Int32Array;
  dist: Uint16Array;
}

/** Fills a Table a few toilets at a time, so the worker can answer others in between. */
export class TableBuilder {
  readonly radius: number;
  private readonly first: Uint32Array;
  private joint = new Int32Array(1 << 16);
  private dist = new Uint16Array(1 << 16);
  private used = 0;
  private next = 0;

  private readonly net: Network;
  private readonly walker: Walker;
  private readonly avoidSteps: boolean;

  constructor(net: Network, walker: Walker, avoidSteps: boolean, radius: number) {
    this.net = net;
    this.walker = walker;
    this.avoidSteps = avoidSteps;
    this.radius = radius;
    this.first = new Uint32Array(net.toilets.length + 1);
  }

  get done(): boolean {
    return this.next >= this.net.toilets.length;
  }

  /** Works for about this many milliseconds, or until finished. */
  run(ms: number): void {
    const until = performance.now() + ms;
    const { net, walker } = this;
    while (this.next < net.toilets.length) {
      const t = this.next++;
      const joint = net.joint[t]!;
      if (joint >= 0) {
        walker.go(joint, Math.round(net.spur[t]! * 10), this.radius, this.avoidSteps);
        this.grow(walker.reached);
        for (let k = 0; k < walker.reached; k++) {
          const j = walker.order[k]!;
          this.joint[this.used] = j;
          this.dist[this.used++] = walker.distance(j);
        }
      }
      this.first[t + 1] = this.used;
      if (performance.now() > until) break;
    }
  }

  table(): Table {
    return {
      radius: this.radius,
      first: this.first,
      joint: this.joint.slice(0, this.used),
      dist: this.dist.slice(0, this.used),
    };
  }

  private grow(extra: number): void {
    if (this.used + extra <= this.joint.length) return;
    const size = Math.max(this.joint.length * 2, this.used + extra);
    const joint = new Int32Array(size);
    joint.set(this.joint);
    const dist = new Uint16Array(size);
    dist.set(this.dist);
    this.joint = joint;
    this.dist = dist;
  }
}
