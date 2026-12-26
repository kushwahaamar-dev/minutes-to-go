import { describe, expect, test } from "vitest";
import type { Need, Network, State } from "../../src/core/types.ts";
import { createEngine } from "../../src/engine/engine.ts";
import { metresPerUnit, project } from "../../src/engine/geo.ts";
import { startable } from "../../src/engine/starts.ts";
import { nextChange, state } from "../../src/hours/index.ts";
import { realCity } from "../real.ts";
import { pick, rng } from "../rng.ts";

const CITIES = [
  "berlin",
  "bologna",
  "brisbane",
  "cologne",
  "freiburg",
  "lyon",
  "munich",
  "newyork",
  "paris",
  "rostock",
  "sanfrancisco",
  "strasbourg",
  "vienna",
  "wellington",
];

/** The reference day of the page and an hour when most lists have something open. */
const MOMENT = { date: "2026-12-30", minute: 13 * 60 };
const CORNERS = 300;
/** A street this near the place asked about that reaches a toilet means the page may not say that none can be reached. */
const NEAR_METRES = 60;
/** The slow solver looks this far: long enough for anything within an hour on foot. */
const LOOK_METRES = 4000;

/** A toilet counts for this person, written again from the rules: no urinal, no filter it fails or does not say. */
function counts(t: Network["toilets"][number], s: State, need: Need): boolean {
  if (t.urinalOnly || s !== "open") return false;
  for (const [wanted, has] of [
    [need.stepFree, t.stepFree],
    [need.free, t.free],
    [need.baby, t.baby],
  ] as const)
    if (wanted && has !== true) return false;
  return true;
}

/**
 * The slow way: plain Dijkstra in metres from one joint over the lines, with no steps for a step-free
 * walk, and whether any toilet that counts and stays open until one gets there is within `LOOK_METRES`.
 */
function reachesOne(
  net: Network,
  adjacent: number[][],
  from: number,
  need: Need,
  open: boolean[],
  list: Parameters<typeof nextChange>[2],
): boolean {
  const byJoint = new Map<number, number[]>();
  net.joint.forEach((j, t) => {
    if (j >= 0 && open[t]) byJoint.set(j, [...(byJoint.get(j) ?? []), t]);
  });
  const best = new Map<number, number>([[from, 0]]);
  const queue: [number, number][] = [[0, from]];
  while (queue.length > 0) {
    queue.sort((p, q) => q[0] - p[0]);
    const [d, j] = queue.pop()!;
    if (d > best.get(j)!) continue;
    for (const t of byJoint.get(j) ?? []) {
      const total = d + net.spur[t]!;
      const until = nextChange(net.toilets[t]!, MOMENT, list);
      const left = until === null ? Infinity : (until - MOMENT.minute) * need.pace * 60;
      if (left > total + 1) return true;
    }
    for (const l of adjacent[j]!) {
      if (need.stepFree && net.lines.kind[l] === 3) continue;
      const to = net.lines.a[l] === j ? net.lines.b[l]! : net.lines.a[l]!;
      const e = d + net.lines.metres[l]!;
      if (e > LOOK_METRES || e >= (best.get(to) ?? Infinity)) continue;
      best.set(to, e);
      queue.push([e, to]);
    }
  }
  return false;
}

describe("a corner begins where one can get somewhere", () => {
  for (const name of CITIES) {
    test(`${name}: ${CORNERS} corners, with and without step-free and at a slow walk`, async () => {
      const city = (await realCity(name))!;
      const engine = createEngine();
      const net = await engine.load(city.streets, city.list);
      const n = net.joints.x.length;
      const adjacent: number[][] = Array.from({ length: n }, () => []);
      for (let l = 0; l < net.lines.a.length; l++) {
        adjacent[net.lines.a[l]!]!.push(l);
        adjacent[net.lines.b[l]!]!.push(l);
      }
      const r = rng(name.length * 77 + 5);
      const bad: string[] = [];
      let islands = 0;
      let said = 0;

      for (const need of [
        { minutes: 10, pace: 1.2, stepFree: false, free: false, baby: false },
        { minutes: 10, pace: 1.2, stepFree: true, free: false, baby: false },
        { minutes: 10, pace: 0.8, stepFree: false, free: false, baby: false },
        { minutes: 10, pace: 0.8, stepFree: true, free: false, baby: false },
      ] satisfies Need[]) {
        const ok = startable(net, need.stepFree).allowed;
        const lost: number[] = [];
        for (let j = 0; j < n; j++) if (!ok[j]) lost.push(j);
        const states = net.toilets.map((t) => state(t, MOMENT, city.list));
        const open = net.toilets.map((t, i) => counts(t, states[i]!, need));

        for (let k = 0; k < CORNERS; k++) {
          // Half of them on streets that lead nowhere, where the fault would be, if there are such.
          const j = lost.length > 0 && k % 2 === 0 ? pick(r, lost) : Math.floor(r() * n);
          if (!ok[j]!) islands++;
          const x = net.joints.x[j]! + Math.round((r() - 0.5) * 2000);
          const y = net.joints.y[j]! + Math.round((r() - 0.5) * 2000);
          const here = await engine.here(x, y, MOMENT, need);
          const first = here.near.find((row) => row.state === "open" && !row.late);
          if (here.off > NEAR_METRES) said++;
          if (first || here.without) continue;
          // The page says that nothing can be reached. Does a street near the place reach one?
          const m = metresPerUnit(y);
          for (let c = 0; c < n; c++) {
            if (Math.hypot(net.joints.x[c]! - x, net.joints.y[c]! - y) * m > NEAR_METRES)
              continue;
            if (reachesOne(net, adjacent, c, need, open, city.list)) {
              if (bad.length < 5)
                bad.push(
                  `${name} ${JSON.stringify(need)} at ${j}: joint ${c} reaches one, the corner began at ${here.joint}`,
                );
              break;
            }
          }
        }
      }
      expect(bad).toEqual([]);
      // The corners that were put on dead ends began somewhere else, and the page can say from where.
      if (islands > 0) expect(said).toBeGreaterThan(0);
    }, 240_000);
  }
});

test("Marienplatz in Munich with step-free on finds the toilets of Marienplatz, not one half an hour away", async () => {
  const city = (await realCity("munich"))!;
  const engine = createEngine();
  await engine.load(city.streets, city.list);
  const need = { minutes: 10, pace: 1.2, stepFree: true, free: false, baby: false };
  const [x, y] = project(11.5755, 48.1374);
  for (const [dx, dy] of [
    [0, 0],
    [300, 0],
    [0, 300],
    [-300, -300],
    [900, 0],
    [0, -900],
  ]) {
    const here = await engine.here(x + dx, y + dy, MOMENT, need);
    const first = here.near.find((n) => n.state === "open" && !n.late);
    expect(first, `${dx},${dy}`).toBeDefined();
    expect(first!.metres, `${dx},${dy}`).toBeLessThan(400);
  }
});
