import type { Streets } from "../core/types.ts";
import { CityFileError } from "./codec.ts";
import { inflatePart, readHeader, storedPart, type PartInfo } from "./container.ts";
import { decodeCity, decodeCoarse, type Coarse } from "./sections.ts";

async function part<T>(
  bytes: Uint8Array,
  info: PartInfo,
  which: number,
  decode: (raw: Uint8Array) => T,
): Promise<T> {
  const raw = await inflatePart(bytes, info, which);
  try {
    return decode(raw);
  } catch (e) {
    if (e instanceof CityFileError) throw e;
    throw new CityFileError(
      "malformed",
      `part ${which}: ${e instanceof Error ? e.message : String(e)}`,
    );
  }
}

/** How many bytes from the start of the file the coarse picture needs. `head` may be only the first bytes. */
export function coarseEnd(head: Uint8Array): number {
  const first = readHeader(head)[0]!;
  return first.offset + first.stored;
}

/** The first picture of the city, from the first part of the file alone. */
export async function readCoarse(bytes: Uint8Array): Promise<Coarse> {
  return part(bytes, readHeader(bytes)[0]!, 1, decodeCoarse);
}

/** The whole city. Both parts are checked, though only the second is unpacked. */
export async function readStreets(bytes: Uint8Array): Promise<Streets> {
  const info = readHeader(bytes);
  storedPart(bytes, info[0]!, 1);
  return part(bytes, info[1]!, 2, decodeCity);
}
