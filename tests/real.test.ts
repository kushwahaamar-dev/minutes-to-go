import { expect, test } from "vitest";
import { FAR, type Need } from "../src/core/types.ts";
import { createEngine } from "../src/engine/engine.ts";
import { project } from "../src/engine/geo.ts";
import { addDays } from "../src/hours/index.ts";
import { realCity } from "./real.ts";
import { rng, pick } from "./rng.ts";
import { solve, usHolidays } from "./slow/solver.ts";
import { windowOf } from "./window.ts";

/** Real pieces of real cities, against the slow solver. Skipped while the files are not there. */
for (const [name, file] of [
  ["paris", "paris"],
  ["newyork", "newyork"],
] as const) {
  const city = await realCity(name, file);
  test.skipIf(!city)(
    `pieces of ${name} agree with the slow solver`,
    async () => {
      if (!city) return;
      const r = rng(name.length * 1000 + 7);
      const bad: string[] = [];
      let compared = 0;
      for (let w = 0; w < 14; w++) {
        const t = pick(r, city.list.toilets);
        const centre = project(t.lon, t.lat);
        const piece = windowOf(city, centre, 600);
        for (let k = 0; k < 4; k++) {
          const need: Need = {
            minutes: pick(r, [2, 3, 5, 10, 15]),
            pace: pick(r, [1.2, 0.8]),
            stepFree: r() < 0.3,
            free: r() < 0.2,
            baby: r() < 0.2,
          };
          const town = {
            ...piece,
            date: addDays(city.list.list.fetched, Math.floor(r() * 15)),
            minute: Math.floor(r() * 1440),
            need,
            ...(name === "newyork" ? { holidays: usHolidays } : {}),
          };
          const want = solve(town);
          if (want.ambiguous) continue;
          const engine = createEngine();
          const net = await engine.load(town.streets, town.list);
          const got = await engine.reach({ date: town.date, minute: town.minute }, need);
          const note = (m: string) =>
            bad.length < 10 && bad.push(`window ${w}.${k}: ${m}`);
          if (got.states.join() !== want.states.join()) note("states");
          if (JSON.stringify(got.count) !== JSON.stringify(want.count)) note("counts");
          for (let i = 0; i < want.joined.length; i++) {
            if (net.joint[i]! >= 0 !== want.joined[i]) note(`toilet ${i} joined`);
          }
          const lim = need.minutes * 60 * need.pace;
          const tol = 1.5;
          for (const [label, mine, theirs] of [
            ["open", got.open, want.open],
            ["unsure", got.unsure, want.unsure],
          ] as const) {
            for (let j = 0; j < theirs.length; j++) {
              const d = theirs[j]!;
              if (
                d <= lim - tol &&
                (mine[j] === FAR || Math.abs(mine[j]! / 10 - d) > tol)
              )
                note(`${label} joint ${j}: ${mine[j]! / 10} vs ${d}`);
              if (d > lim + tol && mine[j] !== FAR)
                note(`${label} joint ${j} beyond limit: ${mine[j]! / 10} vs ${d}`);
            }
          }
          const mt = 1.5 * net.lines.a.length;
          for (const key of ["open", "unsure", "all"] as const) {
            if (Math.abs(got.metres[key] - want.metres[key]) > mt)
              note(`metres ${key}: ${got.metres[key]} vs ${want.metres[key]}`);
          }
          compared++;
        }
      }
      expect(bad).toEqual([]);
      expect(compared).toBeGreaterThan(20);
    },
    300_000,
  );
}
