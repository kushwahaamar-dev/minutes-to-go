/**
 * The city file is a short header and two parts. The first part has what a
 * coarse first picture needs, the second everything else.
 *
 *   "MTGC", version, number of parts,
 *   per part: stored length, length once inflated, CRC-32 of the stored bytes (4 bytes each),
 *   CRC-32 of the header so far,
 *   the parts, each deflated.
 */
import { CityFileError, crc32 } from "./codec.ts";

export const VERSION = 3;
export const PARTS = 2;
const MAGIC = [0x4d, 0x54, 0x47, 0x43];
const ENTRY = 12;
export const HEADER = 6 + ENTRY * PARTS + 4;
/** No part of a real city comes near this; a larger claim is a damaged header. */
const MAX_RAW = 2 ** 28;

export interface PartInfo {
  offset: number;
  stored: number;
  raw: number;
  crc: number;
}

const u32 = (b: Uint8Array, at: number): number =>
  (b[at]! | (b[at + 1]! << 8) | (b[at + 2]! << 16) | (b[at + 3]! << 24)) >>> 0;

function put32(b: Uint8Array, at: number, v: number): void {
  b[at] = v & 255;
  b[at + 1] = (v >>> 8) & 255;
  b[at + 2] = (v >>> 16) & 255;
  b[at + 3] = (v >>> 24) & 255;
}

export function assemble(stored: Uint8Array[], raw: number[]): Uint8Array {
  const out = new Uint8Array(HEADER + stored.reduce((n, p) => n + p.length, 0));
  out.set(MAGIC, 0);
  out[4] = VERSION;
  out[5] = PARTS;
  stored.forEach((p, i) => {
    put32(out, 6 + ENTRY * i, p.length);
    put32(out, 10 + ENTRY * i, raw[i]!);
    put32(out, 14 + ENTRY * i, crc32(p));
  });
  put32(out, HEADER - 4, crc32(out.subarray(0, HEADER - 4)));
  let at = HEADER;
  for (const p of stored) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** Reads and checks the header. `bytes` may be only the beginning of the file. */
export function readHeader(bytes: Uint8Array): PartInfo[] {
  if (bytes.length < 4 || MAGIC.some((m, i) => bytes[i] !== m))
    throw new CityFileError("not a city file", "it does not start with MTGC");
  if (bytes.length < HEADER)
    throw new CityFileError(
      "cut short",
      `the header needs ${HEADER} bytes, got ${bytes.length}`,
    );
  if (bytes[4] !== VERSION)
    throw new CityFileError(
      "unknown version",
      `version ${bytes[4]}, this reader knows ${VERSION}`,
    );
  if (bytes[5] !== PARTS)
    throw new CityFileError("malformed", `${bytes[5]} parts, expected ${PARTS}`);
  if (u32(bytes, HEADER - 4) !== crc32(bytes.subarray(0, HEADER - 4)))
    throw new CityFileError("damaged", "the header checksum does not match");
  const parts: PartInfo[] = [];
  let offset = HEADER;
  for (let i = 0; i < PARTS; i++) {
    const stored = u32(bytes, 6 + ENTRY * i);
    const raw = u32(bytes, 10 + ENTRY * i);
    if (raw > MAX_RAW)
      throw new CityFileError("too large", `part ${i + 1} claims ${raw} bytes`);
    parts.push({ offset, stored, raw, crc: u32(bytes, 14 + ENTRY * i) });
    offset += stored;
  }
  return parts;
}

/** The stored bytes of a part, once they are all there and match their checksum. */
export function storedPart(bytes: Uint8Array, part: PartInfo, which: number): Uint8Array {
  if (bytes.length < part.offset + part.stored)
    throw new CityFileError(
      "cut short",
      `part ${which} needs ${part.offset + part.stored} bytes, the file has ${bytes.length}`,
    );
  const stored = bytes.subarray(part.offset, part.offset + part.stored);
  if (crc32(stored) !== part.crc)
    throw new CityFileError("damaged", `part ${which} does not match its checksum`);
  return stored;
}

export async function inflatePart(
  bytes: Uint8Array,
  part: PartInfo,
  which: number,
): Promise<Uint8Array> {
  const stored = storedPart(bytes, part, which);
  const out = new Uint8Array(part.raw);
  let n = 0;
  try {
    const reader = new Blob([stored.slice()])
      .stream()
      .pipeThrough(new DecompressionStream("deflate-raw"))
      .getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (n + value.length > part.raw) {
        await reader.cancel();
        throw new CityFileError(
          "damaged",
          `part ${which} inflates to more than the ${part.raw} bytes the header says`,
        );
      }
      out.set(value, n);
      n += value.length;
    }
  } catch (e) {
    if (e instanceof CityFileError) throw e;
    throw new CityFileError("damaged", `part ${which} does not inflate`);
  }
  if (n !== part.raw)
    throw new CityFileError(
      "damaged",
      `part ${which} inflates to ${n} bytes, not ${part.raw}`,
    );
  return out;
}
