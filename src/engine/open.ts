import { readStreets } from "../city/index.ts";
import type { CityEngine, CityList, Engine } from "../core/types.ts";

/** An engine that can also be given a city file as it came off the network. */
export const withOpen = (engine: Engine): CityEngine => ({
  ...engine,
  async open(bytes: Uint8Array, list: CityList) {
    const streets = await readStreets(bytes);
    return { streets, network: await engine.load(streets, list) };
  },
});
