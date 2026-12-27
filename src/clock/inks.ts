import { darkness, type Sun } from "../light/index.ts";
import { paletteAt } from "../look/index.ts";

/** The colours the day is drawn in. */
export interface Inks {
  ink: string;
  /** Squares for toilets whose hours are not known: light enough to stay behind the ink. */
  hollow: string;
  accent: string;
  onAccent: string;
  /** The paper behind a minute of the day. */
  paper(minute: number): string;
}

/** Ink and a share of it for the empty squares: seen on white paper and on blue, behind the full ones. */
const HOLLOW = "66";

export function inksAt(dark: number, sun: Sun): Inks {
  const p = paletteAt(dark);
  return {
    ink: p.ink,
    hollow: p.ink + HOLLOW,
    accent: p.accent,
    onAccent: p.onAccent,
    paper: (minute) => paletteAt(darkness(minute, sun)).ground,
  };
}

/** In forced colours the canvas is not recoloured for us, so it is drawn in the system's own. The empty squares stay outlines, in the text colour: GrayText is a red in some browsers. */
export function forcedInks(): Inks | null {
  if (!matchMedia("(forced-colors: active)").matches) return null;
  const probe = document.body.appendChild(document.createElement("i"));
  const read = (name: string) => {
    probe.style.color = name;
    return getComputedStyle(probe).color;
  };
  const paper = read("Canvas");
  const inks: Inks = {
    ink: read("CanvasText"),
    hollow: read("CanvasText"),
    accent: read("Highlight"),
    onAccent: read("HighlightText"),
    paper: () => paper,
  };
  probe.remove();
  return inks;
}
