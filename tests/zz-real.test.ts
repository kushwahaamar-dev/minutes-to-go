import { test } from "vitest";
import { createEngine } from "../src/engine/engine.ts";
import { realCity } from "./real.ts";
test("real", async () => {
  const c = await realCity("paris");
  if (!c) return;
  console.log(
    c.streets.city,
    c.streets.joints.x.length,
    c.streets.lines.a.length,
    c.streets.mapped.length,
    c.streets.ground.length,
    c.list.toilets.length,
  );
  const e = createEngine();
  let t = performance.now();
  const net = await e.load(c.streets, c.list);
  console.log(
    "load",
    Math.round(performance.now() - t),
    net.toilets.length,
    "joined",
    net.joint.filter((j) => j >= 0).length,
    "no street",
    net.joint.filter((j) => j < 0).length,
  );
  t = performance.now();
  const r = await e.reach(
    { date: "2026-12-30", minute: 14 * 60 },
    { minutes: 5, pace: 1.2, stepFree: false, free: false, baby: false },
  );
  console.log("reach", Math.round(performance.now() - t), r.count, r.metres);
}, 60000);
