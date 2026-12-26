import type { LineKind, State } from "../core/types.ts";

/** Pairs of zoom and a value, in zoom order. Between two stops the value moves in a straight line. */
export type Stops = [zoom: number, value: number][];

export interface MarkLook {
  fill: string;
  edge: string;
  ink: string;
}

/**
 * Everything a designer may want to change. Colours are "#rrggbb", lengths are CSS pixels.
 * Two themes can be blended (see `blend`), so keep the shape of a theme the same.
 */
export interface MapTheme {
  name: string;
  ground: { sea: string; land: string; water: string; green: string };
  /** How wide a street of each kind is, by zoom. */
  widths: Record<LineKind, Stops>;
  /** The zoom from which each kind of line is drawn at all, fully 1.5 zooms later. Footpaths come last, so that the city is not a mesh from far away. */
  reveal: Record<LineKind, number>;
  /** Streets that nothing lights. Thinner than `floorPx` they keep that width and lose brightness. */
  quiet: {
    color: string;
    scale: number;
    floorPx: number;
    floorDevicePx: number;
    thinFade: number;
    boost: number;
  };
  /** Streets where only an unsure toilet is within the walk: a broken line. */
  unsure: {
    color: string;
    scale: number;
    /** Never wider than this, so that the pattern stays a line even on a wide street. */
    maxPx: number;
    floorPx: number;
    /** Never thinner than this many device pixels, whatever the screen. */
    floorDevicePx: number;
    thinFade: number;
    boost: number;
    dashPx: number;
    gapPx: number;
  };
  /**
   * Thinner than floorPx a street keeps that width and its ink follows its width:
   * thinFade 0 keeps full ink, 1 follows it, and boost lifts it so that a dense
   * grid of hairlines still reads as a net.
   */
  lit: {
    color: string;
    scale: number;
    floorPx: number;
    /** Never thinner than this many device pixels, so that far out a lit street keeps a pixel of full ink. */
    floorDevicePx: number;
    thinFade: number;
    boost: number;
  };
  marks: {
    size: Stops;
    /** By zoom: no two marks are nearer than this many mark sizes, so that far out the city is not a heap of windows. */
    gap: Stops;
    /** Fewer open toilets than these in the city get larger windows: [count, factor]. */
    few: [number, number][];
    /** The zoom from which each kind of mark appears. */
    appear: Record<State, number>;
    /** What a mark of each kind is of the open one's size. */
    scale: Record<State, number>;
    open: MarkLook;
    unsure: MarkLook;
    shut: MarkLook;
    out: MarkLook;
    /** The corner somebody chose. */
    corner: MarkLook;
    way: { color: string; casing: string; widthPx: number };
  };
  labels: {
    font: string;
    color: string;
    halo: string;
    haloPx: number;
    /** Sizes in pixels. */
    sizes: Record<"district" | "quarter" | "park" | "water" | "station", number>;
    /** Where a label of rank 0 starts to show, and how much later each rank follows. */
    from: Record<"district" | "quarter" | "park" | "water" | "station", number>;
    rankStep: number;
    /** Wide district names are given up from this zoom on. */
    districtUntil: number;
    /** The names of streets, set along them. */
    streets: {
      size: number;
      /** No street is named below this zoom. */
      from: number;
      /** Space kept between a name and the corner at either end of its block, in pixels. */
      end: number;
      /** A street is named once in a square of this many pixels. */
      spacingPx: number;
      /** At most this many names at once, on a phone and on a laptop. */
      most: [number, number];
      /** True: the street's line stops where its name stands. False: the name stands beside the line. */
      cut: boolean;
      /** Beside the line: the space between the line and the name. */
      gap: number;
    };
  };
  /** How a street goes out or comes on between two reaches. */
  crossover: { ms: number; ease: "smooth" | "linear" };
}

export function widthAt(stops: Stops, zoom: number): number {
  if (zoom <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [z1, v1] = stops[i];
    if (zoom <= z1) {
      const [z0, v0] = stops[i - 1];
      return v0 + ((v1 - v0) * (zoom - z0)) / (z1 - z0);
    }
  }
  return stops[stops.length - 1][1];
}

const HEX = /^#[0-9a-f]{6}$/i;

export function parseColour(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function mixColour(a: string, b: string, t: number): string {
  let out = "#";
  for (let i = 1; i < 7; i += 2) {
    const x = parseInt(a.slice(i, i + 2), 16);
    const y = parseInt(b.slice(i, i + 2), 16);
    out += Math.round(x + (y - x) * t)
      .toString(16)
      .padStart(2, "0");
  }
  return out;
}

function mix(a: unknown, b: unknown, t: number): unknown {
  if (typeof a === "number" && typeof b === "number") return a + (b - a) * t;
  if (typeof a === "string" && typeof b === "string")
    return HEX.test(a) && HEX.test(b) ? mixColour(a, b, t) : t < 0.5 ? a : b;
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length ? a.map((x, i) => mix(x, b[i], t)) : t < 0.5 ? a : b;
  if (a && b && typeof a === "object" && typeof b === "object")
    return Object.fromEntries(
      Object.entries(a).map(([key, value]) => [
        key,
        mix(value, (b as Record<string, unknown>)[key], t),
      ]),
    );
  return t < 0.5 ? a : b;
}

/** The same for a flat list of colours. */
export function blendColours<T extends object>(a: T, b: T, t: number): T {
  return mix(a, b, t) as T;
}

/** Colours, numbers and stops move in a straight line; names and anything else switch halfway. */
export function blend(a: MapTheme, b: MapTheme, t: number): MapTheme {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return mix(a, b, t) as MapTheme;
}
