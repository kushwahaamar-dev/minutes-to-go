import { expect, test } from "vitest";
import type { Need } from "../../src/core/types.ts";
import { walkMinutes } from "../../src/core/walk.ts";
import { createEngine } from "../../src/engine/engine.ts";
import { realCity } from "../real.ts";
import { rng } from "../rng.ts";

const CITIES = ["newyork", "paris", "munich", "berlin", "lyon", "wellington"];
const NEED: Need = { minutes: 10, pace: 1.2, stepFree: false, free: false, baby: false };

test("a corner lists at most five, nearest first, none beyond 45 minutes unless it is the only one listed as open", async () => {
  const bad: string[] = [];
  let rows = 0;
  let withOthers = 0;
  for (const name of CITIES) {
    const city = (await realCity(name))!;
    const engine = createEngine();
    const net = await engine.load(city.streets, city.list);
    const r = rng(name.length + 11);
    for (const minute of [4 * 60, 14 * 60, 23 * 60]) {
      for (let k = 0; k < 80; k++) {
        const j = Math.floor(r() * net.joints.x.length);
        const here = await engine.here(
          net.joints.x[j]!,
          net.joints.y[j]!,
          { date: "2026-12-30", minute },
          NEED,
        );
        const note = (what: string) =>
          bad.length < 8 && bad.push(`${name} ${minute} joint ${j}: ${what}`);
        if (here.near.length > 5) note(`${here.near.length} rows`);
        rows += here.near.length;
        for (let i = 1; i < here.near.length; i++)
          if (here.near[i]!.metres < here.near[i - 1]!.metres)
            note("rows are not in order of distance");
        const first = here.near.findIndex((n) => n.state === "open" && !n.late);
        const others = here.near.filter((n) => n.state !== "open" || n.late);
        const far = here.near.filter((n) => walkMinutes(n.metres, NEED.pace) > 45);
        const open = here.near.filter((n) => n.state === "open" && !n.late);
        if (far.length > 0 && (open.length !== 1 || far.some((n) => n !== open[0])))
          note("a row beyond 45 minutes that is not the only one listed as open");
        if (others.length > 2) note("more than two late or unsure rows");
        if (others.length > 0) withOthers++;
        if (others.some((n) => first >= 0 && here.near.indexOf(n) > first))
          note("a late or unsure row after the first open one");
      }
    }
  }
  expect(bad).toEqual([]);
  expect(rows).toBeGreaterThan(1000);
  expect(withOthers).toBeGreaterThan(20);
}, 120_000);
