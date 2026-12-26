import { blend, type MapTheme } from "./theme.ts";

/** Stands for a reach that does not exist: no street is within it. */
export const NONE = -1e4;

export interface Radii {
  /** Metres of the walk before and after the change. */
  before: number;
  after: number;
  /**
   * The lit reach is: within `before` and `after` at once, or within `out` of what was lit
   * before, or within `in` of what is lit after. Between the two ends the lit part of a street
   * retreats towards the toilets that shut, and grows out from the ones that open.
   */
  out: number;
  in: number;
}

const ease = (kind: "smooth" | "linear", p: number) =>
  kind === "smooth" ? p * p * (3 - 2 * p) : p;

/**
 * Two reaches and the way between them, as numbers for one uniform. Right at 0 and 1,
 * and every street between has gone out or come on in the order of its walk from the toilet.
 */
export class Crossover {
  private before = 0;
  private after = 0;
  private fresh = false;
  private start = 0;
  private ms = 0;
  private last = -Infinity;
  private kind: "smooth" | "linear" = "smooth";

  /** Starts a change at `now`. `fresh`: the toilets differ, otherwise only the walk does. */
  to(now: number, radius: number, fresh: boolean, ms: number, kind: "smooth" | "linear") {
    const since = now - this.last;
    this.last = now;
    // When changes follow each other faster than the crossover is long, each one finishes before the next.
    this.ms = since < ms ? Math.max(40, since * 1.2) : ms;
    this.before = this.after;
    this.after = radius;
    this.fresh = fresh;
    this.start = now;
    this.kind = kind;
  }

  /** Jumps without any movement, as for the first picture of a city. */
  set(radius: number) {
    this.before = this.after = radius;
    this.ms = 0;
    this.last = -Infinity;
  }

  get done(): boolean {
    return this.ms === 0 || this.progress(performance.now()) >= 1;
  }

  private progress(now: number): number {
    return this.ms <= 0 ? 1 : Math.min(1, Math.max(0, (now - this.start) / this.ms));
  }

  at(now: number): Radii {
    const p = this.progress(now);
    if (p >= 1) return { before: NONE, after: this.after, out: NONE, in: this.after };
    const e = ease(this.kind, p);
    if (this.fresh)
      return {
        before: this.before,
        after: this.after,
        out: this.before * (1 - e),
        in: p <= 0 ? NONE : this.after * e,
      };
    const r = this.before + (this.after - this.before) * e;
    return { before: this.before, after: this.after, out: r, in: r };
  }
}

/** A theme moving into another one. */
export class ThemeFade {
  private from: MapTheme;
  private to: MapTheme;
  private start = 0;
  private ms = 0;

  constructor(theme: MapTheme) {
    this.from = this.to = theme;
  }

  /** Starts from what is on screen at `now`. */
  go(next: MapTheme, now: number, ms: number) {
    this.from = this.at(now);
    this.to = next;
    this.start = now;
    this.ms = ms;
  }

  get target(): MapTheme {
    return this.to;
  }

  moving(now: number): boolean {
    return this.ms > 0 && now - this.start < this.ms;
  }

  at(now: number): MapTheme {
    if (this.ms <= 0) return this.to;
    const p = Math.min(1, (now - this.start) / this.ms);
    return blend(this.from, this.to, p * p * (3 - 2 * p));
  }
}
