import { expect, test } from "vitest";
import { FAR } from "../../src/core/types.ts";
import { createEngine } from "../../src/engine/engine.ts";
import { rng } from "../rng.ts";
import { solve } from "../slow/solver.ts";
import { makeTown } from "../town.ts";

const TOWNS = Number(process.env.TOWNS ?? 3000);

test(`${TOWNS} random towns agree with the slow solver`, async () => {
  const bad: string[] = [];
  let lit = 0;
  let cutByWater = 0;
  for (let seed = 1; seed <= TOWNS; seed++) {
    const town = makeTown(rng(seed));
    const want = solve(town);
    if (want.ambiguous) continue;
    const engine = createEngine();
    const net = await engine.load(town.streets, town.list);
    const { need } = town;
    const moment = { date: town.date, minute: town.minute };
    const got = await engine.reach(moment, need);
    const note = (what: string) => bad.length < 8 && bad.push(`town ${seed}: ${what}`);

    if (net.toilets.map((t) => t.id).join() !== want.ids.join()) note("toilets differ");
    if (got.states.join() !== want.states.join())
      note(`states ${got.states} vs ${want.states}`);
    if (JSON.stringify(got.count) !== JSON.stringify(want.count)) note("counts differ");
    for (let t = 0; t < want.joined.length; t++) {
      if (net.joint[t]! >= 0 !== want.joined[t])
        note(`toilet ${t} joined ${net.joint[t]} vs ${want.joined[t]}`);
      if (!want.joined[t] && net.toilets[t]!.from === "list") cutByWater++;
    }
    const lim = need.minutes * 60 * need.pace;
    const tol = 1.5;
    const nJoints = town.streets.joints.x.length;
    for (const [name, mine, theirs] of [
      ["open", got.open, want.open],
      ["unsure", got.unsure, want.unsure],
    ] as const) {
      for (let j = 0; j < nJoints; j++) {
        const d = theirs[j]!;
        const m = mine[j]!;
        if (d <= lim - tol) {
          if (m === FAR || Math.abs(m / 10 - d) > tol)
            note(`${name} joint ${j}: ${m / 10} vs ${d}`);
          else lit++;
        } else if (d > lim + tol && m !== FAR)
          note(`${name} joint ${j}: ${m / 10} vs ${d} beyond the limit`);
      }
    }
    const mt = 1.5 * net.lines.a.length;
    for (const k of ["open", "unsure", "all"] as const) {
      if (Math.abs(got.metres[k] - want.metres[k]) > mt)
        note(`metres ${k}: ${got.metres[k]} vs ${want.metres[k]}`);
    }

    // The same answer from a wider search: more joints known, none of them different.
    await engine.reach(moment, { ...need, minutes: 15, pace: 1.2 });
    const again = await engine.reach(moment, need);
    if (
      again.open.join() !== got.open.join() ||
      again.unsure.join() !== got.unsure.join()
    )
      note("a wider table changed the answer");
  }
  expect(bad).toEqual([]);
  expect(lit).toBeGreaterThan(TOWNS * 3);
  expect(cutByWater).toBeGreaterThan(0);
}, 600_000);
