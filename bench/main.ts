import type { CityList, Engine, Need } from "../src/core/types.ts";
import { createClient } from "../src/engine/client.ts";
import { createEngine } from "../src/engine/engine.ts";
import { bigCity } from "../tests/big.ts";
import { readStreets } from "../src/city/index.ts";

const params = new URLSearchParams(location.search);
const mode = params.get("mode") ?? "worker";
const need: Need = { minutes: 5, pace: 1.2, stepFree: false, free: false, baby: false };
const day = "2026-12-30";

const median = (xs: number[]) =>
  [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

async function run() {
  const real = params.get("city");
  const city = real
    ? {
        streets: await readStreets(
          new Uint8Array(await (await fetch(`${real}.bin`)).arrayBuffer()),
        ),
        list: (await (await fetch(`${real}.json`)).json()) as CityList,
      }
    : bigCity();
  const engine: Engine = mode === "worker" ? createClient() : createEngine();
  const t0 = performance.now();
  await engine.load(city.streets, city.list);
  const t1 = performance.now();
  await engine.reach({ date: day, minute: 14 * 60 }, need);
  const t2 = performance.now();

  const s0 = performance.now();
  await engine.reach({ date: day, minute: 14 * 60 + 1 }, { ...need, minutes: 15 });
  const switchRightAway = performance.now() - s0;
  const early: number[] = [];
  for (let i = 1; i <= 20; i++) {
    const s = performance.now();
    await engine.reach(
      { date: day, minute: 14 * 60 + 7 * i },
      { ...need, minutes: [2, 3, 5][i % 3]! },
    );
    early.push(performance.now() - s);
  }
  await new Promise((r) => setTimeout(r, 6000));
  const late: number[] = [];
  for (let i = 1; i <= 30; i++) {
    const s = performance.now();
    await engine.reach(
      { date: day, minute: 9 * 60 + 11 * i },
      { ...need, minutes: [5, 10, 15][i % 3]!, pace: i % 2 ? 1.2 : 0.8 },
    );
    late.push(performance.now() - s);
  }
  const s = performance.now();
  await engine.reach({ date: day, minute: 600 }, { ...need, stepFree: true });
  const stepFree = performance.now() - s;

  let memory: number | null = null;
  const measure = (
    performance as unknown as {
      measureUserAgentSpecificMemory?: () => Promise<{ bytes: number }>;
    }
  ).measureUserAgentSpecificMemory;
  try {
    if (measure) memory = (await measure.call(performance)).bytes / 2 ** 20;
  } catch {
    memory = null;
  }
  return {
    mode,
    isolated: crossOriginIsolated,
    load: t1 - t0,
    firstReach: t2 - t1,
    loadAndFirst: t2 - t0,
    earlyMedian: median(early),
    earlyMax: Math.max(...early),
    lateMedian: median(late),
    lateMax: Math.max(...late),
    switchRightAway,
    stepFreeFirst: stepFree,
    joints: city.streets.joints.x.length,
    lines: city.streets.lines.a.length,
    memoryMB: memory,
  };
}

run().then(
  (r) => ((window as unknown as { result: unknown }).result = r),
  (e) => ((window as unknown as { result: unknown }).result = { error: String(e) }),
);
