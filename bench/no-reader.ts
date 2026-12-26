import type { Streets } from "../src/core/types.ts";

/** Stands in for the city file reader unless MTG_CITY_READER points at the real one. */
export function readStreets(_bytes: Uint8Array): Promise<Streets> {
  throw new Error("Set MTG_CITY_READER to the city file reader to bench a real city");
}
