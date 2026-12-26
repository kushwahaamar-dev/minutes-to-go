import { describe, expect, it } from "vitest";
import type { Need } from "../../src/core/types.ts";
import { createEngine } from "../../src/engine/engine.ts";
import { filterCounts } from "../../src/filters/counts.ts";
import { realCity } from "../real.ts";

const need = (over: Partial<Need> = {}): Need => ({
  minutes: 10,
  pace: 1.2,
  stepFree: false,
  free: false,
  baby: false,
  ...over,
});

/** The count the page shows is the engine's. What each filter would do must be what choosing it then does. */
describe.each(["newyork", "paris"])("what a filter does to the count in %s", (name) => {
  it.each([14 * 60, 23 * 60])(
    "is what the engine counts once it is chosen, at minute %i",
    async (minute) => {
      const city = (await realCity(name))!;
      const engine = createEngine();
      const network = await engine.load(city.streets, city.list);
      const moment = { date: "2026-12-23", minute };
      const base = await engine.reach(moment, need());
      const counts = filterCounts(network.toilets, base.states, {
        stepFree: false,
        free: false,
        baby: false,
      });
      for (const [key, filter] of [
        ["stepFree", { stepFree: true }],
        ["free", { free: true }],
        ["baby", { baby: true }],
      ] as const) {
        const chosen = await engine.reach(moment, need(filter));
        expect(counts[key].on, `${name} ${key}`).toBe(chosen.count.open);
        expect(counts[key].off).toBe(base.count.open);
      }
    },
  );

  it("counts against the filters already on", async () => {
    const city = (await realCity(name))!;
    const engine = createEngine();
    const network = await engine.load(city.streets, city.list);
    const moment = { date: "2026-12-23", minute: 14 * 60 };
    const withStep = await engine.reach(moment, need({ stepFree: true }));
    const counts = filterCounts(network.toilets, withStep.states, {
      stepFree: true,
      free: false,
      baby: false,
    });
    expect(counts.stepFree.on).toBe(withStep.count.open);
    expect(counts.free.off).toBe(withStep.count.open);
    const both = await engine.reach(moment, need({ stepFree: true, free: true }));
    expect(counts.free.on).toBe(both.count.open);
  });
});
