import { test } from "vitest";
import { createEngine } from "/tmp/work/work/mtg-engine/src/engine/engine.ts";
import { bigCity } from "/tmp/work/work/mtg-engine/tests/big.ts";
test("bench", async () => {
  let t = performance.now();
  const city = bigCity();
  console.log(
    "make",
    Math.round(performance.now() - t),
    "joints",
    city.streets.joints.x.length,
    "lines",
    city.streets.lines.a.length,
  );
  const need = { minutes: 5, pace: 1.2, stepFree: false, free: false, baby: false };
  const m = { date: "2026-12-30", minute: 14 * 60 };
  const e = createEngine();
  t = performance.now();
  const net = await e.load(city.streets, city.list);
  console.log(
    "load",
    Math.round(performance.now() - t),
    net.toilets.length,
    "joined",
    net.joint.filter((j) => j >= 0).length,
  );
  t = performance.now();
  const r = await e.reach(m, need);
  console.log("first reach", Math.round(performance.now() - t), r.count, r.metres);
  for (let i = 0; i < 5; i++) {
    t = performance.now();
    await e.reach({ ...m, minute: m.minute + 7 * (i + 1) }, need);
    console.log("reach", (performance.now() - t).toFixed(1));
  }
  await new Promise((res) => setTimeout(res, 3000));
  for (let i = 0; i < 5; i++) {
    t = performance.now();
    await e.reach({ ...m, minute: m.minute + 11 * (i + 1) }, { ...need, minutes: 15 });
    console.log("reach15", (performance.now() - t).toFixed(1));
  }
  const mu = process.memoryUsage();
  console.log(
    "MB heap",
    mu.heapUsed >> 20,
    "ext",
    mu.arrayBuffers >> 20,
    "rss",
    mu.rss >> 20,
  );
}, 120000);
