/**
 * Ink on paper. By day the paper is white, after sunset it is blue, and in between it is on the way.
 * The ink stays ink, so whatever is readable at noon is readable at midnight.
 * Every colour on the page and on the map comes from here.
 */
export interface Palette {
  /** The paper: the ground of the page and of the map's land. */
  ground: string;
  /** Text, and the streets one can be in. */
  ink: string;
  /** Second text and every line that carries meaning. */
  mute: string;
  /** Hairlines of the page that carry nothing. */
  rule: string;
  /** The streets out of reach. */
  quiet: string;
  water: string;
  green: string;
  sea: string;
  /** The streets within reach. */
  lit: string;
  /** Hours nobody wrote down: outlines and the sign for them. */
  unsure: string;
  /** The broken line of the map, and of its legend: about 3.2 to 1 on the paper, so that the streets within reach are plainly heavier. */
  broken: string;
  /** A toilet listed as open is a white window at every hour. */
  window: string;
  /** The paper behind the hours of the clock: white between sunrise and sunset, blue outside. */
  skyLight: string;
  skyDark: string;
  /** The seal: what the visitor chose. The moment on the clock, the corner, the way from it. */
  accent: string;
  /** Text on the seal. */
  onAccent: string;
}

const INK = "#131b24";
const WHITE_PAPER = "#f4f6f3";
const BLUE_PAPER = "#a6b9c8";
const SEAL = "#b0270e";

export const DAY: Palette = {
  ground: WHITE_PAPER,
  ink: INK,
  mute: "#46525c",
  rule: "#d3d9dc",
  quiet: "#c1c9cd",
  water: "#dae3e8",
  green: "#e3eadf",
  sea: "#dae3e8",
  lit: INK,
  unsure: "#46525c",
  broken: "#868a8d",
  window: "#ffffff",
  skyLight: WHITE_PAPER,
  skyDark: BLUE_PAPER,
  accent: SEAL,
  onAccent: "#ffffff",
};

export const NIGHT: Palette = {
  ...DAY,
  ground: BLUE_PAPER,
  mute: "#35414b",
  rule: "#8fa4b4",
  quiet: "#8297a7",
  water: "#95aaba",
  green: "#9fb6bc",
  sea: "#95aaba",
  unsure: "#35414b",
  broken: "#535f6b",
};

/** Two families, sizes in pixels. */
export const TYPE = {
  /** Sentences, headings, names and running text. */
  text: { family: "Newsreader", fallback: "Georgia, serif", plain: 420, strong: 620 },
  /** Figures, times, controls, facts and the names on the map. */
  plain: {
    family: "Schibsted Grotesk",
    fallback: "system-ui, sans-serif",
    plain: 450,
    strong: 700,
  },
  size: { small: 14, text: 17, lead: 23, figure: 52 },
};

/** Steps of space, in pixels. */
export const SPACE = [0, 4, 8, 12, 16, 24, 32, 48] as const;

export const RADIUS = 2;
