/** node data/streets/time.ts CITY.bin ...: reading time in Node, best of five. */
import { readFileSync } from "node:fs";
import { coarseEnd, readCoarse, readStreets } from "../../src/city/index.ts";

for (const path of process.argv.slice(2)) {
  const bytes = readFileSync(path);
  const best = { coarse: Infinity, full: Infinity };
  for (let i = 0; i < 5; i++) {
    let t = performance.now();
    await readCoarse(bytes.subarray(0, coarseEnd(bytes)));
    best.coarse = Math.min(best.coarse, performance.now() - t);
    t = performance.now();
    await readStreets(bytes);
    best.full = Math.min(best.full, performance.now() - t);
  }
  console.log(
    path,
    bytes.length,
    "coarse ms",
    best.coarse.toFixed(0),
    "full ms",
    best.full.toFixed(0),
  );
}
