import { expect, test } from "vitest";
import { FAR } from "../../src/core/types.ts";
import { createEngine } from "../../src/engine/engine.ts";
import { startable } from "../../src/engine/starts.ts";
import { rng } from "../rng.ts";
import { makeTown } from "../town.ts";

const TOWNS = 600;

test("the same input gives the same network and the same answers, twice over", async () => {
  for (let seed = 1; seed <= 60; seed++) {
    const town = makeTown(rng(seed));
    const moment = { date: town.date, minute: town.minute };
    const out: string[] = [];
    for (let run = 0; run < 2; run++) {
      const engine = createEngine();
      const net = await engine.load(town.streets, town.list);
      const reach = await engine.reach(moment, town.need);
      const day = await engine.day(town.date, town.need);
      const here = await engine.here(
        town.streets.joints.x[0]!,
        town.streets.joints.y[0]!,
        moment,
        town.need,
      );
      const snapshot = (v: object) =>
        JSON.stringify(v, (_, x) =>
          ArrayBuffer.isView(x) ? Array.from(x as unknown as ArrayLike<number>) : x,
        );
      out.push(snapshot({ net, reach, day, here }));
    }
    expect(out[1]).toBe(out[0]);
  }
});

test("the network is whole: every line and toilet points at a joint that exists", async () => {
  for (let seed = 1; seed <= TOWNS; seed++) {
    const town = makeTown(rng(seed));
    const net = await createEngine().load(town.streets, town.list);
    const joints = net.joints.x.length;
    const { a, b, first, x, y, metres } = net.lines;
    expect(first.length).toBe(a.length + 1);
    expect(first[a.length]).toBe(x.length);
    expect(y.length).toBe(x.length);
    for (let l = 0; l < a.length; l++) {
      expect(a[l]).toBeLessThan(joints);
      expect(b[l]).toBeLessThan(joints);
      expect(first[l + 1]! - first[l]!).toBeGreaterThanOrEqual(2);
      // a line is drawn from its first joint to its second
      expect([x[first[l]!], y[first[l]!]]).toEqual([
        net.joints.x[a[l]!],
        net.joints.y[a[l]!],
      ]);
      expect([x[first[l + 1]! - 1], y[first[l + 1]! - 1]]).toEqual([
        net.joints.x[b[l]!],
        net.joints.y[b[l]!],
      ]);
    }
    net.joint.forEach((j) => expect(j).toBeLessThan(joints));
    const before = town.streets.lines.metres.reduce((s, m) => s + m, 0);
    const after = metres.reduce((s, m) => s + m, 0);
    expect(Math.abs(after - before)).toBeLessThan(0.01 * a.length + 0.5);
  }
});

test("the clock, a corner and the map tell the same story", async () => {
  let compared = 0;
  for (let seed = 1; seed <= TOWNS; seed++) {
    const town = makeTown(rng(seed));
    const engine = createEngine();
    const net = await engine.load(town.streets, town.list);
    // A walk begins on a street from which one can get somewhere, so look from one of those.
    const starts = startable(net, town.need.stepFree).allowed;
    let j = seed % town.streets.joints.x.length;
    while (!starts[j]) j = (j + 1) % starts.length;
    const x = net.joints.x[j]!;
    const y = net.joints.y[j]!;
    const day = await engine.day(town.date, town.need);
    const here = await engine.here(x, y, { date: town.date, minute: 0 }, town.need);
    expect(here.joint).toBe(j);
    for (const q of [0, 17, 33, 48, 70, 95]) {
      const moment = { date: town.date, minute: q * 15 };
      const reach = await engine.reach(moment, town.need);
      expect(day.open[q]).toBe(reach.count.open);
      expect(day.unsure[q]).toBe(reach.count.unsure);
      const expected = reach.open[j] !== FAR ? 2 : reach.unsure[j] !== FAR ? 1 : 0;
      expect(here.day[q], `town ${seed} quarter ${q}`).toBe(expected);
      compared++;
    }
    const now = { date: town.date, minute: town.minute };
    const reach = await engine.reach(now, town.need);
    const corner = await engine.here(x, y, now, town.need);
    const nearest = corner.near.find((n) => n.state === "open" && !n.late);
    const { minutes, pace } = town.need;
    const lost = (until: number | null) =>
      until === null ? 0 : Math.max(0, minutes - (until - town.minute)) * pace * 600;
    if (reach.open[j] !== FAR) {
      const best = corner.near
        .filter((n) => n.state === "open" && !n.late)
        .map((n) => n.metres * 10 + lost(n.until));
      expect(Math.min(...best), `town ${seed}`).toBeCloseTo(reach.open[j]!, 6);
    } else if (nearest) {
      expect(nearest.metres).toBeGreaterThan(minutes * pace * 60);
    }
    if (nearest) {
      const way = await engine.path(x, y, nearest.toilet, town.need);
      expect(way, `town ${seed}`).not.toBeNull();
      expect(Math.abs(way!.metres - nearest.metres)).toBeLessThan(0.1);
      expect(Array.from(way!.points.slice(0, 2))).toEqual([x, y]);
    }
  }
  expect(compared).toBeGreaterThan(3000);
});
