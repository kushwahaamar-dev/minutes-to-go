import { coarseEnd, readCoarse, readStreets } from "../../src/city/index.ts";

declare global {
  interface Window {
    bench: (url: string) => Promise<Record<string, number>>;
  }
}

/** Times the reading of one city file in the page: fetch, first part, whole file. */
window.bench = async (url) => {
  const t0 = performance.now();
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
  const t1 = performance.now();
  const coarse = await readCoarse(bytes.subarray(0, coarseEnd(bytes)));
  const t2 = performance.now();
  const streets = await readStreets(bytes);
  const t3 = performance.now();
  return {
    bytes: bytes.length,
    coarseBytes: coarseEnd(bytes),
    fetchMs: t1 - t0,
    coarseMs: t2 - t1,
    fullMs: t3 - t2,
    lines: streets.lines.a.length,
    coarseRoads: coarse.roads.first.length - 1,
  };
};
