import type { Need, Network, Reach, Streets } from "../core/types.ts";
import { buildGeometry, type Geometry } from "./geometry.ts";
import { lookAt } from "./look.ts";
import type { Frame } from "./renderer.ts";
import type { MapTheme } from "./theme.ts";
import { Crossover, ThemeFade } from "./transition.ts";
import { mainMatrix, matrixFrom, metresPerPx, type Camera } from "./view.ts";

export const walkMetres = (need: Need) => need.minutes * 60 * need.pace;

const sameArray = (a: Uint16Array, b: Uint16Array) => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};

/**
 * Everything the picture depends on, apart from the card: the city's geometry, the reach
 * shown and the one before it, the theme and how each is moving. It answers one question,
 * "what is the frame at this moment", for the map on screen and for a picture alike.
 */
export class Stage {
  geometry: Geometry | undefined;
  reach: Reach | undefined;
  readonly crossover = new Crossover();
  readonly theme: ThemeFade;
  private matrix = new Float64Array(16);
  private mvp = new Float32Array(16);

  constructor(theme: MapTheme) {
    this.theme = new ThemeFade(theme);
    this.crossover.set(-1e4);
  }

  setCity(streets: Streets, network: Network) {
    this.geometry = buildGeometry(network, streets.ground);
    this.reach = undefined;
    this.crossover.set(-1e4);
  }

  /**
   * Takes a reach. Returns true when its arrays differ from the one before and must be sent
   * to the card; when only the minutes changed the same reach is already there.
   */
  show(
    reach: Reach,
    need: Need,
    now: number,
    ms: number,
    kind: MapTheme["crossover"]["ease"],
  ) {
    const before = this.reach;
    const same =
      before !== undefined &&
      (before === reach ||
        (before.moment.date === reach.moment.date &&
          before.moment.minute === reach.moment.minute &&
          sameArray(before.open, reach.open) &&
          sameArray(before.unsure, reach.unsure)));
    this.reach = reach;
    if (before === undefined || ms <= 0) this.crossover.set(walkMetres(need));
    else this.crossover.to(now, walkMetres(need), !same, ms, kind);
    return !same;
  }

  moving(now: number): boolean {
    return !this.crossover.done || this.theme.moving(now);
  }

  /** `width` and `height` are the drawing buffer's, in device pixels. */
  frame(cam: Camera, dpr: number, now: number, width: number, height: number): Frame {
    const geometry = this.geometry!;
    const ppm = dpr / metresPerPx(cam);
    return {
      mvp: matrixFrom(mainMatrix(cam, this.matrix), geometry.origin, this.mvp),
      width,
      height,
      ppm,
      look: lookAt(this.theme.at(now), cam.zoom, dpr, ppm),
      radii: this.crossover.at(now),
    };
  }
}
