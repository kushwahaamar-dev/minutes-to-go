import { TYPE, paletteAt } from "../look/index.ts";
import type { SharePicture } from "./props.ts";
import type { Words } from "../words/index.ts";

export type Size = { width: number; height: number };
export const WIDE: Size = { width: 1200, height: 630 };
export const TALL: Size = { width: 1080, height: 1350 };

/** The city, the hour, the count and the map. No position. */
export function drawShare(
  p: SharePicture,
  size: Size,
  cityName: string,
  share: Words["share"],
): HTMLCanvasElement {
  const { width, height } = size;
  const palette = paletteAt(p.dark);
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const g = out.getContext("2d")!;
  g.fillStyle = palette.ground;
  g.fillRect(0, 0, width, height);

  const wide = width > height;
  const pad = Math.round(width * 0.05);
  const mapBox = wide
    ? {
        x: Math.round(width * 0.46),
        y: 0,
        w: width - Math.round(width * 0.46),
        h: height,
      }
    : {
        x: 0,
        y: Math.round(height * 0.42),
        w: width,
        h: height - Math.round(height * 0.42),
      };
  g.drawImage(p.map(mapBox.w, mapBox.h), mapBox.x, mapBox.y);

  const family = `"${TYPE.plain.family}", ${TYPE.plain.fallback}`;
  g.fillStyle = palette.ink;
  g.textBaseline = "alphabetic";
  g.font = `${TYPE.plain.strong} ${Math.round(height * (wide ? 0.07 : 0.05))}px ${family}`;
  g.fillText(cityName, pad, pad + height * (wide ? 0.07 : 0.05));
  g.fillStyle = palette.accent;
  g.fillText(p.time, pad, pad + height * (wide ? 0.07 : 0.05) * 2.3);
  g.fillStyle = palette.ink;
  const figure = Math.round(height * (wide ? 0.3 : 0.17));
  g.font = `${TYPE.plain.strong} ${figure}px ${family}`;
  const baseline = wide ? height * 0.66 : height * 0.3;
  g.fillText(p.open, pad, baseline);
  g.fillStyle = palette.mute;
  g.font = `${TYPE.plain.plain} ${Math.round(height * (wide ? 0.04 : 0.028))}px ${family}`;
  g.fillText(share.of(p.listed), pad, baseline + height * (wide ? 0.07 : 0.045));
  g.fillText(share.open, pad, baseline + height * (wide ? 0.12 : 0.08));
  return out;
}
