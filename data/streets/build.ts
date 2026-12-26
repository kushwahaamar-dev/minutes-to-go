/**
 * node data/streets/build.ts EXTRACT.jsonl.gz OUT.bin [proof]
 *
 * Reads what read.py made and writes the city file. With `proof`, also OUT.proof.json: how much walking
 * distances change against the network with nothing folded.
 */
import { renameSync, writeFileSync } from "node:fs";
import { writeStreets } from "../../src/city/write.ts";
import type { Streets } from "../../src/core/types.ts";
import { groundOf } from "./ground.ts";
import { mercator, metresPerUnit } from "./geo.ts";
import { loadExtract } from "./load.ts";
import { mappedToilets } from "./mapped.ts";
import { buildNetwork } from "./network.ts";
import { prove } from "./proof.ts";
import { labelsOf, spotsOf } from "./places.ts";

const MAX_STREET_SPOTS = 3000;

export async function build(input: string, maxStreets = MAX_STREET_SPOTS) {
  const extract = await loadExtract(input);
  const [, cy] = mercator(extract.lon0, extract.lat0);
  const mpu = metresPerUnit(cy);
  const border = extract.ground.find((g) => g.kind === "border")?.polys ?? null;
  const gates = extract.points.filter((p) => p.tags.barrier !== undefined);
  const net = buildNetwork(
    { ways: extract.ways, squares: extract.squares, gates, border },
    mpu,
  );
  const { joints, lines, names } = net.finished;
  const labels = labelsOf(extract, mpu);
  const streets: Streets = {
    city: extract.city,
    made: extract.made,
    joints,
    lines,
    names,
    ground: groundOf(extract.ground, mpu),
    barriers: { first: new Uint32Array(1), x: new Int32Array(0), y: new Int32Array(0) },
    labels,
    spots: spotsOf(extract, lines, names, labels, mpu, maxStreets),
    mapped: mappedToilets(extract),
  };
  return { streets, net, extract, mpu };
}

async function main() {
  const [, , input, out, proof] = process.argv;
  if (!input || !out) throw new Error("usage: build.ts EXTRACT.jsonl.gz OUT.bin");
  const t0 = Date.now();
  const { streets, net, mpu } = await build(input);
  const bytes = writeStreets(streets);
  writeFileSync(out + ".part", bytes);
  renameSync(out + ".part", out);
  if (proof === "proof")
    writeFileSync(
      out.replace(/\.bin$/, ".proof.json"),
      JSON.stringify(prove(net.full, streets, mpu), null, 1),
    );
  console.log(
    JSON.stringify({
      city: streets.city,
      joints: streets.joints.x.length,
      lines: streets.lines.a.length,
      points: streets.lines.x.length,
      ground: streets.ground.length,
      labels: streets.labels.length,
      spots: streets.spots.length,
      mapped: streets.mapped.length,
      bytes: bytes.length,
      seconds: (Date.now() - t0) / 1000,
      ...net.stats,
    }),
  );
}

if (process.argv[1] === new URL(import.meta.url).pathname) await main();
