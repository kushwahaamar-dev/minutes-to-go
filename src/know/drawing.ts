import { DAY } from "../look/tokens.ts";
import { esc } from "./html.ts";
import type { Format } from "../words/format.ts";
import type { en } from "../words/en/index.ts";

type Words = (typeof en)["how"]["walk"]["figure"];

/** One drawn unit is this many metres. Every figure in the caption is measured from the drawing. */
const METRES_PER_UNIT = 0.8;

const CORNER = { x: 300, y: 180 };
const END = { x: 340, y: 180 };
const TOILET = { x: 300, y: 80 };
const CROSS_X = 120;
const STREET_TOP = 80;
const STREET_BOTTOM = 180;

const length = (points: { x: number; y: number }[]) =>
  points.reduce(
    (sum, p, i) =>
      i ? sum + Math.hypot(p.x - points[i - 1]!.x, p.y - points[i - 1]!.y) : 0,
    0,
  );

/** The way from the corner round to the toilet. */
const ROUTE = [
  CORNER,
  { x: CROSS_X, y: STREET_BOTTOM },
  { x: CROSS_X, y: STREET_TOP },
  TOILET,
];

const pts = (p: { x: number; y: number }[]) => p.map((q) => `${q.x},${q.y}`).join(" ");

export function drawingFigures(pace: number) {
  const straight = length([CORNER, TOILET]) * METRES_PER_UNIT;
  const walk = length(ROUTE) * METRES_PER_UNIT;
  return {
    straight,
    walk,
    straightMinutes: Math.max(1, Math.round(straight / (pace * 60))),
    walkMinutes: Math.round(walk / (pace * 60)),
  };
}

/** A corner, a toilet, and a street that stops between them. */
export function drawing(w: Words, f: Format, pace: number): string {
  const m = drawingFigures(pace);
  const minute = (n: number) => w.minutes(n, f);
  const caption = w.caption(
    f.distance(Math.round(m.straight / 10) * 10),
    f.distance(Math.round(m.walk / 10) * 10),
    minute(m.straightMinutes),
    minute(m.walkMinutes),
  );
  const street = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
  return `<figure class="drawing">
<svg viewBox="0 0 500 250" role="img" aria-labelledby="drawing-title drawing-text">
<title id="drawing-title">${esc(w.label)}</title>
<desc id="drawing-text">${esc(caption)}</desc>
<rect x="${CROSS_X + 10}" y="${STREET_TOP + 10}" width="${480 - CROSS_X - 30}" height="${STREET_BOTTOM - STREET_TOP - 20}" fill="var(--rule)" opacity="0.7"/>
<g class="streets" fill="none" stroke="var(--mute)" stroke-width="2" stroke-linecap="round">
${street({ x: 20, y: STREET_BOTTOM }, END)}
${street({ x: 20, y: STREET_TOP }, { x: 480, y: STREET_TOP })}
${street({ x: CROSS_X, y: STREET_TOP }, { x: CROSS_X, y: STREET_BOTTOM })}
</g>
<line x1="${END.x}" y1="${END.y - 7}" x2="${END.x}" y2="${END.y + 7}" stroke="var(--ink)" stroke-width="2.5"/>
<line x1="${CORNER.x}" y1="${CORNER.y}" x2="${TOILET.x}" y2="${TOILET.y}" stroke="var(--ink)" stroke-width="1" stroke-dasharray="5 4"/>
<polyline points="${pts(ROUTE)}" fill="none" stroke="var(--ink)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
<rect x="${TOILET.x - 9}" y="${TOILET.y - 9}" width="18" height="18" fill="${DAY.window}" stroke="var(--ink)" stroke-width="2"/>
<line x1="${TOILET.x}" y1="${TOILET.y - 9}" x2="${TOILET.x}" y2="${TOILET.y + 9}" stroke="var(--ink)" stroke-width="1"/>
<line x1="${TOILET.x - 9}" y1="${TOILET.y}" x2="${TOILET.x + 9}" y2="${TOILET.y}" stroke="var(--ink)" stroke-width="1"/>
<circle cx="${CORNER.x}" cy="${CORNER.y}" r="7" fill="var(--accent)"/>
<g class="fact" font-size="16" fill="var(--ink)" stroke="var(--ground)" stroke-width="4" paint-order="stroke">
<text x="${CORNER.x + 110}" y="${STREET_TOP + 55}" fill="var(--mute)">${esc(w.block)}</text>
<text x="${CORNER.x - 12}" y="${CORNER.y + 28}" text-anchor="end">${esc(w.corner)}</text>
<text x="${END.x + 8}" y="${END.y + 28}">${esc(w.end)}</text>
<text x="${TOILET.x + 16}" y="${TOILET.y - 14}">${esc(w.toilet)}</text>
<text x="${CORNER.x + 10}" y="${(CORNER.y + TOILET.y) / 2 + 4}">${esc(w.line)}</text>
<text x="${CROSS_X + 8}" y="${(STREET_TOP + STREET_BOTTOM) / 2 + 4}">${esc(w.route)}</text>
</g>
</svg>
<figcaption>${esc(caption)}</figcaption>
</figure>`;
}
