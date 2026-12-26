import { deflateRawSync } from "node:zlib";
import type { Streets } from "../core/types.ts";
import { assemble } from "./container.ts";
import { makeCoarse } from "./coarse.ts";
import { encodeCity, encodeCoarse } from "./sections.ts";

/** Node only: the builder writes the file, browsers only read it. */
export function writeStreets(streets: Streets): Uint8Array {
  const raw = [encodeCoarse(makeCoarse(streets)), encodeCity(streets)];
  const stored = raw.map((r) => new Uint8Array(deflateRawSync(r, { level: 9 })));
  return assemble(
    stored,
    raw.map((r) => r.length),
  );
}
