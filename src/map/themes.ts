import type { LineKind } from "../core/types.ts";
import type { MapTheme, Stops } from "./theme.ts";

/** A street of 10 m, drawn in pixels: about 0.45 of its real width, and never more than 30. */
const street: Stops = [
  [8, 0.04],
  [10, 0.15],
  [11, 0.3],
  [12, 0.55],
  [13, 0.95],
  [14, 1.8],
  [15, 3.2],
  [16, 5.8],
  [17, 10],
  [18, 17],
  [19, 26],
  [20, 30],
];

const times = (stops: Stops, k: number): Stops => stops.map(([z, v]) => [z, v * k]);

const widths: Record<LineKind, Stops> = {
  street,
  main: times(street, 1.7),
  path: times(street, 0.5),
  steps: times(street, 0.6),
  square: times(street, 0.8),
  bridge: times(street, 1.1),
};

/**
 * The drawing, in ink on paper. The colours here are a first guess: `src/look` sets the
 * real ones for the white paper and the blue paper, and moves between them.
 */
export const day: MapTheme = {
  name: "day",
  ground: { sea: "#dae3e8", land: "#f4f6f3", water: "#dae3e8", green: "#e3eadf" },
  widths,
  reveal: { main: 7, bridge: 8, street: 8.5, square: 10, path: 10.5, steps: 12 },
  quiet: {
    color: "#c1c9cd",
    scale: 1,
    floorPx: 0.5,
    floorDevicePx: 0,
    thinFade: 1,
    boost: 2,
  },
  unsure: {
    color: "#868a8d",
    scale: 0.7,
    maxPx: 1.3,
    floorPx: 0.5,
    floorDevicePx: 1,
    thinFade: 1,
    boost: 3,
    dashPx: 4,
    gapPx: 5,
  },
  lit: {
    color: "#131b24",
    scale: 1.15,
    floorPx: 0.8,
    floorDevicePx: 2,
    thinFade: 0,
    boost: 1.7,
  },
  marks: {
    size: [
      [9, 8],
      [11, 11],
      [12, 14],
      [13, 16],
      [15, 21],
      [17, 26],
    ],
    gap: [
      [10, 4.2],
      [12, 2.8],
      [14, 1.8],
    ],
    few: [
      [30, 1.5],
      [100, 1.25],
    ],
    appear: { open: 0, unsure: 12, shut: 15, out: 16 },
    scale: { open: 1, unsure: 0.75, shut: 0.55, out: 0.55 },
    open: { fill: "#ffffff", edge: "#131b24", ink: "#131b24" },
    unsure: { fill: "#f4f6f3", edge: "#131b24", ink: "#131b24" },
    shut: { fill: "#131b24", edge: "#131b24", ink: "#f4f6f3" },
    out: { fill: "#131b24", edge: "#131b24", ink: "#f4f6f3" },
    corner: { fill: "#b0270e", edge: "#ffffff", ink: "#ffffff" },
    way: { color: "#b0270e", casing: "#ffffff", widthPx: 4 },
  },
  labels: {
    font: '"Schibsted Grotesk", system-ui, sans-serif',
    color: "#131b24",
    halo: "#f4f6f3",
    haloPx: 2,
    sizes: { district: 13, quarter: 12, park: 12, water: 12, station: 11.5 },
    from: { district: 8.5, quarter: 10.5, park: 10.5, water: 9.5, station: 13 },
    rankStep: 0.6,
    districtUntil: 14.5,
    streets: {
      size: 12,
      from: 15.5,
      end: 10,
      spacingPx: 640,
      most: [14, 24],
      cut: true,
      gap: 3,
    },
  },
  crossover: { ms: 220, ease: "smooth" },
};
