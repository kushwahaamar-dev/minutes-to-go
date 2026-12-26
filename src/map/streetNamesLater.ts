import type { Network } from "../core/types.ts";
import type { Box } from "./labels.ts";
import type { MapTheme } from "./theme.ts";
import type { Camera } from "./view.ts";
import type { Placed, StreetNames } from "./streetNames.ts";

type Part = typeof import("./streetNames.ts");
let part: Promise<Part> | undefined;

/**
 * The street names behind the same four calls, with their code fetched once the first picture is up:
 * the names come a moment after the lit streets and nothing before them waits for the code.
 */
export class StreetNamesLater {
  private inner: StreetNames | null = null;
  private job = 0;
  private city: { network: Network; names: readonly string[]; done: () => void } | null =
    null;
  private started = false;

  setCity(network: Network, names: readonly string[], done: () => void) {
    this.clear();
    this.city = { network, names, done };
    if (this.started) this.run();
  }

  /** Called when the streets have been lit. */
  begin() {
    if (this.started) return;
    this.started = true;
    if (this.city) this.run();
  }

  clear() {
    this.job++;
    this.city = null;
    this.inner?.clear();
  }

  invalidate() {
    this.inner?.invalidate();
  }

  paint(
    ctx: CanvasRenderingContext2D,
    cam: Camera,
    theme: MapTheme,
    taken: readonly Box[],
  ): Placed[] {
    return this.inner?.paint(ctx, cam, theme, taken) ?? [];
  }

  private run() {
    const job = this.job;
    void (part ??= import("./streetNames.ts")).then(({ StreetNames }) => {
      if (job !== this.job || !this.city) return;
      this.inner ??= new StreetNames();
      this.inner.setCity(this.city.network, this.city.names, this.city.done);
    });
  }
}
