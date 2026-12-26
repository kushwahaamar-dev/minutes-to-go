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

const shared = {
  widths,
  glow: { radiusPx: 7 },
  crossover: { ms: 220, ease: "smooth" as const },
  labels: {
    font: '"Schibsted Grotesk", system-ui, sans-serif',
    haloPx: 3,
    sizes: { district: 13, quarter: 11.5, park: 11.5, water: 12, station: 11 },
    from: { district: 8.5, quarter: 12.5, park: 13.5, water: 10.5, station: 14.5 },
    rankStep: 0.8,
    districtUntil: 14.5,
  },
};

/** Paper and ink: a pale town, quiet streets in warm grey, lit streets in deep ultramarine. */
export const day: MapTheme = {
  name: "day",
  ground: { sea: "#e6ecf1", land: "#f7f4ee", water: "#d3e0ea", green: "#e5ebdc" },
  widths: shared.widths,
  quiet: { color: "#b9b2a4", scale: 1, floorPx: 0.5, thinFade: 1, boost: 2 },
  unsure: {
    color: "#5f6f9c",
    scale: 1,
    floorPx: 1,
    thinFade: 1,
    boost: 3,
    dashPx: 4,
    gapPx: 3.5,
    outlinePx: 1.4,
    hatchPx: 5,
    hatchWidthPx: 1.5,
    outlineFromPx: 3.5,
    outlineToPx: 6,
  },
  lit: {
    color: "#2230f0",
    casing: "#f7f4ee",
    casingPx: 1.4,
    scale: 1.15,
    floorPx: 0.6,
    thinFade: 1,
    boost: 3,
  },
  glow: { color: "#4a5cff", alpha: 0.3, radiusPx: shared.glow.radiusPx },
  marks: {
    size: [
      [10, 7],
      [13, 12],
      [15, 22],
      [17, 26],
    ],
    gap: [
      [0, 44],
      [17, 44],
      [19, 30],
    ],
    appear: { open: 10.5, unsure: 13.5, shut: 15, out: 15.5 },
    open: { fill: "#2230f0", edge: "#ffffff", ink: "#ffffff" },
    unsure: { fill: "#f7f4ee", edge: "#5f6f9c", ink: "#5f6f9c" },
    shut: { fill: "#e9e4da", edge: "#8d857a", ink: "#8d857a" },
    out: { fill: "#f7f4ee", edge: "#a79f93", ink: "#a79f93" },
    corner: { fill: "#14172e", edge: "#ffffff", ink: "#ffffff" },
    way: { color: "#14172e", casing: "#ffffff", widthPx: 4 },
  },
  labels: {
    ...shared.labels,
    color: "#5d5a54",
    halo: "#f7f4ee",
    water: "#6f8ea6",
    green: "#6f8a62",
  },
  crossover: shared.crossover,
};

/** The same town after dark: indigo ground, lit streets in ice cyan. */
export const dusk: MapTheme = {
  name: "dusk",
  ground: { sea: "#080a15", land: "#10132a", water: "#0a1124", green: "#12202b" },
  widths: shared.widths,
  quiet: { color: "#3a4070", scale: 1, floorPx: 0.5, thinFade: 1, boost: 2 },
  unsure: {
    color: "#9aa2dc",
    scale: 1,
    floorPx: 1,
    thinFade: 1,
    boost: 3,
    dashPx: 4,
    gapPx: 3.5,
    outlinePx: 1.4,
    hatchPx: 5,
    hatchWidthPx: 1.5,
    outlineFromPx: 3.5,
    outlineToPx: 6,
  },
  lit: {
    color: "#a4f6ff",
    casing: "#10132a",
    casingPx: 1.4,
    scale: 1.15,
    floorPx: 0.6,
    thinFade: 1,
    boost: 3,
  },
  glow: { color: "#2fd2ff", alpha: 0.4, radiusPx: shared.glow.radiusPx },
  marks: {
    size: [
      [10, 7],
      [13, 12],
      [15, 22],
      [17, 26],
    ],
    gap: [
      [0, 44],
      [17, 44],
      [19, 30],
    ],
    appear: { open: 10.5, unsure: 13.5, shut: 15, out: 15.5 },
    open: { fill: "#a4f6ff", edge: "#10132a", ink: "#10132a" },
    unsure: { fill: "#10132a", edge: "#9aa2dc", ink: "#9aa2dc" },
    shut: { fill: "#191d3a", edge: "#5c628f", ink: "#5c628f" },
    out: { fill: "#10132a", edge: "#464c78", ink: "#464c78" },
    corner: { fill: "#ffffff", edge: "#10132a", ink: "#10132a" },
    way: { color: "#ffffff", casing: "#10132a", widthPx: 4 },
  },
  labels: {
    ...shared.labels,
    color: "#8f95c4",
    halo: "#10132a",
    water: "#5d7fb0",
    green: "#6f9a86",
  },
  crossover: shared.crossover,
};
