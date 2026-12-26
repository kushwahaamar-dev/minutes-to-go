/** The two lights of the page. Every colour on the page and on the map comes from here. */
export interface Palette {
  /** The ground of the page and of the map's land. */
  ground: string;
  /** Text, and the streets that are lit by day. */
  ink: string;
  /** Second text and every line that carries meaning. */
  mute: string;
  /** Hairlines of the page that carry nothing. */
  rule: string;
  /** The streets nothing lights. */
  quiet: string;
  water: string;
  green: string;
  sea: string;
  /** What is lit: the streets, the windows of the clock. */
  lit: string;
  /** The glow around lit streets by night. */
  glow: string;
  /** Toilets nobody says anything about, and the streets near them. */
  unsure: string;
  /** The sky behind the clock, light between sunrise and sunset and dark outside. */
  skyLight: string;
  skyDark: string;
  /** The chosen moment and the chosen corner, nothing else. */
  accent: string;
  /** Text on top of the accent. */
  onAccent: string;
}

export const DAY: Palette = {
  ground: "#f7f8f6",
  ink: "#131b24",
  mute: "#55616b",
  rule: "#d3d9dc",
  quiet: "#c3cacf",
  water: "#d5dfe6",
  green: "#dde6da",
  sea: "#e6ebea",
  lit: "#131b24",
  glow: "#131b24",
  unsure: "#55616b",
  skyLight: "#e4eaec",
  skyDark: "#c9d2d7",
  accent: "#c93a16",
  onAccent: "#ffffff",
};

export const NIGHT: Palette = {
  ground: "#0e1a26",
  ink: "#eafbf5",
  mute: "#9fb6c2",
  rule: "#22384a",
  quiet: "#22384a",
  water: "#0a141e",
  green: "#12302d",
  sea: "#0a141e",
  lit: "#eafbf5",
  glow: "#4fa3b5",
  unsure: "#7fa2b4",
  skyLight: "#24405a",
  skyDark: "#122231",
  accent: "#ff7a5c",
  onAccent: "#0e1a26",
};

/** One family, plain cut, two weights. Sizes in pixels. */
export const TYPE = {
  family: "Recursive",
  fallback: "system-ui, sans-serif",
  weight: { text: 450, strong: 750 },
  size: { small: 13, text: 16, lead: 20, figure: 52 },
  /** Slightly tight in large sizes. */
  tracking: { figure: "-0.03em", lead: "-0.01em", text: "0" },
};

/** Steps of space, in pixels. */
export const SPACE = [0, 4, 8, 12, 16, 24, 32, 48] as const;

export const RADIUS = 2;
