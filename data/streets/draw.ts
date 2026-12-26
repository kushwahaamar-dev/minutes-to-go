/**
 * node data/streets/draw.ts CITY.bin OUT.png [WIDTH]
 *
 * Draws a city from its streets alone, for looking at.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { crc32 } from "../../src/city/codec.ts";
import { readStreets } from "../../src/city/index.ts";
import type { Streets } from "../../src/core/types.ts";

const PAPER = [247, 244, 238];
const COLOUR: Record<string, number[]> = {
  land: [252, 250, 246],
  water: [196, 215, 226],
  green: [214, 226, 205],
};
const INK: [number[], number][] = [
  [[40, 44, 52], 1.3],
  [[40, 44, 52], 2.4],
  [[92, 98, 108], 0.8],
  [[150, 110, 90], 0.8],
  [[92, 98, 108], 0.8],
  [[40, 44, 52], 2.4],
];

function png(w: number, h: number, rgb: Uint8Array): Uint8Array {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
  }
  const chunk = (type: string, data: Uint8Array): Buffer => {
    const b = Buffer.alloc(12 + data.length);
    b.writeUInt32BE(data.length, 0);
    b.write(type, 4, "latin1");
    b.set(data, 8);
    b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length);
    return b;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head),
    chunk("IDAT", deflateSync(raw, { level: 6 })),
    chunk("IEND", new Uint8Array(0)),
  ]);
}

export function draw(
  s: Streets,
  width: number,
): { w: number; h: number; png: Uint8Array } {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const g of s.ground)
    if (g.kind === "land")
      for (let i = 0; i < g.rings[0]!.length; i += 2) {
        x0 = Math.min(x0, g.rings[0]![i]!);
        x1 = Math.max(x1, g.rings[0]![i]!);
        y0 = Math.min(y0, g.rings[0]![i + 1]!);
        y1 = Math.max(y1, g.rings[0]![i + 1]!);
      }
  const pad = (x1 - x0) * 0.02;
  x0 -= pad;
  x1 += pad;
  y0 -= pad;
  y1 += pad;
  const k = width / (x1 - x0);
  const w = width;
  const h = Math.ceil((y1 - y0) * k);
  const px = new Uint8Array(w * h * 3);
  for (let i = 0; i < w * h; i++) px.set(PAPER, i * 3);

  for (const kind of ["land", "water", "green"] as const)
    for (const g of s.ground) {
      if (g.kind !== kind) continue;
      const edges: [number, number, number, number][] = [];
      for (const ring of g.rings)
        for (let i = 0; i + 3 < ring.length; i += 2)
          edges.push([
            (ring[i]! - x0) * k,
            (ring[i + 1]! - y0) * k,
            (ring[i + 2]! - x0) * k,
            (ring[i + 3]! - y0) * k,
          ]);
      let top = Infinity;
      let bottom = -Infinity;
      for (const e of edges) {
        top = Math.min(top, e[1], e[3]);
        bottom = Math.max(bottom, e[1], e[3]);
      }
      for (
        let row = Math.max(0, Math.floor(top));
        row <= Math.min(h - 1, Math.ceil(bottom));
        row++
      ) {
        const yc = row + 0.5;
        const xs: number[] = [];
        for (const [ax, ay, bx, by] of edges)
          if (ay > yc !== by > yc) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2)
          for (
            let col = Math.max(0, Math.ceil(xs[i]! - 0.5));
            col < Math.min(w, Math.ceil(xs[i + 1]! - 0.5));
            col++
          )
            px.set(COLOUR[kind]!, (row * w + col) * 3);
      }
    }

  const L = s.lines;
  const order = [0, 4, 3, 2, 5, 1].flatMap((kind) =>
    Array.from({ length: L.a.length }, (_, i) => i).filter((i) => L.kind[i] === kind),
  );
  const scale = Math.max(1, width / 3000);
  for (const i of order) {
    const [ink, wd] = INK[L.kind[i]!]!;
    const half = (wd * scale) / 2;
    for (let p = L.first[i]!; p + 1 < L.first[i + 1]!; p++) {
      const ax = (L.x[p]! - x0) * k;
      const ay = (L.y[p]! - y0) * k;
      const bx = (L.x[p + 1]! - x0) * k;
      const by = (L.y[p + 1]! - y0) * k;
      const dx = bx - ax;
      const dy = by - ay;
      const len2 = dx * dx + dy * dy;
      for (
        let row = Math.max(0, Math.floor(Math.min(ay, by) - half - 1));
        row <= Math.min(h - 1, Math.ceil(Math.max(ay, by) + half + 1));
        row++
      )
        for (
          let col = Math.max(0, Math.floor(Math.min(ax, bx) - half - 1));
          col <= Math.min(w - 1, Math.ceil(Math.max(ax, bx) + half + 1));
          col++
        ) {
          const qx = col + 0.5 - ax;
          const qy = row + 0.5 - ay;
          const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (qx * dx + qy * dy) / len2));
          const d = Math.hypot(qx - t * dx, qy - t * dy);
          const a = Math.max(0, Math.min(1, half + 0.5 - d));
          if (a === 0) continue;
          const at = (row * w + col) * 3;
          for (let c = 0; c < 3; c++)
            px[at + c] = Math.round(px[at + c]! * (1 - a) + ink![c]! * a);
        }
    }
  }
  return { w, h, png: png(w, h, px) };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const [, , input, out, width] = process.argv;
  const s = await readStreets(readFileSync(input!));
  const { w, h, png: bytes } = draw(s, Number(width ?? 3000));
  writeFileSync(out!, bytes);
  console.log(`${out}: ${w} x ${h}`);
}
