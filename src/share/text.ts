import { TYPE } from "../look/index.ts";

type Context = CanvasRenderingContext2D;

export const fonts = {
  text: (weight: number, px: number) =>
    `${weight} ${px}px "${TYPE.text.family}", ${TYPE.text.fallback}`,
  plain: (weight: number, px: number) =>
    `${weight} ${px}px "${TYPE.plain.family}", ${TYPE.plain.fallback}`,
};

/** The faces a picture is set in, loaded before anything is drawn. */
export const loadFonts = (): Promise<unknown> =>
  Promise.all([
    document.fonts.load(fonts.text(TYPE.text.strong, 20)),
    document.fonts.load(fonts.text(TYPE.text.plain, 20)),
    document.fonts.load(fonts.plain(TYPE.plain.strong, 20)),
    document.fonts.load(fonts.plain(TYPE.plain.plain, 20)),
  ]);

/** Breaks words into lines no wider than `width` in the font the context has now. */
export function wrap(g: Context, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && g.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Writes the lines one under the other from a baseline; returns the baseline after the last. */
export function lines(
  g: Context,
  text: string,
  x: number,
  y: number,
  width: number,
  step: number,
): number {
  for (const line of wrap(g, text, width)) {
    g.fillText(line, x, y);
    y += step;
  }
  return y;
}
