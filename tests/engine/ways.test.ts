import { expect, test } from "vitest";
import type { Need, Path } from "../../src/core/types.ts";
import { directions } from "../../src/corner/directions.ts";
import { plain } from "../../src/corner/names.ts";
import { createEngine } from "../../src/engine/engine.ts";
import { metresPerUnit } from "../../src/engine/geo.ts";
import { formatFor } from "../../src/words/format.ts";
import { en } from "../../src/words/en/index.ts";
import { realCity } from "../real.ts";
import { rng } from "../rng.ts";

const CITIES = ["paris", "berlin", "newyork", "munich", "vienna", "lyon"];
const WAYS = 10;
const MOMENT = { date: "2026-12-30", minute: 13 * 60 };
const NEED: Need = { minutes: 10, pace: 1.2, stepFree: false, free: false, baby: false };

/** The drawn line as metres: its points and how far along it each one is. */
function drawn(path: Path) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < path.points.length; i += 2) {
    xs.push(path.points[i]!);
    ys.push(path.points[i + 1]!);
  }
  const along = [0];
  for (let i = 1; i < xs.length; i++)
    along.push(
      along[i - 1]! +
        Math.hypot(xs[i]! - xs[i - 1]!, ys[i]! - ys[i - 1]!) * metresPerUnit(ys[i]!),
    );
  return { xs, ys, along };
}

/** The point on the drawn line this far along it. */
function at(line: ReturnType<typeof drawn>, metres: number): [number, number] {
  const { xs, ys, along } = line;
  let i = 1;
  while (i < along.length - 1 && along[i]! < metres) i++;
  const span = along[i]! - along[i - 1]! || 1;
  const u = Math.min(1, Math.max(0, (metres - along[i - 1]!) / span));
  return [xs[i - 1]! + u * (xs[i]! - xs[i - 1]!), ys[i - 1]! + u * (ys[i]! - ys[i - 1]!)];
}

test(`${WAYS * CITIES.length} ways in ${CITIES.length} cities say what the drawn line does`, async () => {
  const f = formatFor("en", "paris");
  const bad: string[] = [];
  let checked = 0;
  let turns = 0;
  let steps = 0;
  let named = 0;
  for (const name of CITIES) {
    const city = (await realCity(name))!;
    const engine = createEngine();
    const net = await engine.load(city.streets, city.list);
    const r = rng(name.length * 31 + 9);
    const byName = new Map<string, number[]>();
    net.lines.name.forEach((n, l) => {
      const s = city.streets.names[n]!;
      if (n !== 0) byName.set(s, [...(byName.get(s) ?? []), l]);
    });
    for (let k = 0, tried = 0; k < WAYS && tried < 200; tried++) {
      const j = Math.floor(r() * net.joints.x.length);
      const x = net.joints.x[j]! + Math.round((r() - 0.5) * 800);
      const y = net.joints.y[j]! + Math.round((r() - 0.5) * 800);
      const here = await engine.here(x, y, MOMENT, NEED);
      const to = here.near.find((n) => n.state === "open" && !n.late);
      if (!to || to.metres < 60) continue;
      const path = (await engine.path(x, y, to.toilet, NEED))!;
      if (!path) {
        bad.push(`${name}: no way to the toilet the corner named`);
        continue;
      }
      k++;
      checked++;
      const note = (what: string) =>
        bad.length < 12 && bad.push(`${name} #${k}: ${what}`);
      const line = drawn(path);
      const total = line.along[line.along.length - 1]!;
      const sum = path.legs.reduce((s, l) => s + l.metres, 0) + path.door.metres;
      if (Math.abs(sum - path.metres) > 1)
        note(`legs and door add to ${sum}, the way is ${path.metres}`);
      if (Math.abs(total - path.metres) > 0.03 * total + 3)
        note(`the drawn line is ${total} m, the way ${path.metres}`);
      if (path.legs.some((l) => l.kind === "steps") !== path.steps)
        note("steps disagree");

      // Each leg begins at a point of the drawn line; the metres along the line at which it does.
      const bounds = path.legs.map((leg) => {
        const v = line.xs.findIndex((vx, k) => vx === leg.x && line.ys[k] === leg.y);
        return v < 0 ? NaN : line.along[v]!;
      });
      bounds.push(line.along[line.along.length - 2]!);
      if (bounds.slice(0, -1).some(Number.isNaN))
        note("a leg does not begin on the drawn line");
      if (bounds.some((m, k) => k > 0 && m < bounds[k - 1]!))
        note("legs go back along the line");
      path.legs.forEach((leg, i) => {
        const from = bounds[i]!;
        const to = bounds[i + 1]!;
        if (leg.name && !Number.isNaN(from + to)) {
          // A short connector with no name may have been folded into the leg, so any of three points will do.
          const samples = [from + 2, (from + to) / 2, to - 2].map((m) => at(line, m));
          const lines = byName.get(leg.name) ?? [];
          const near = lines.some((l) => {
            for (let p = net.lines.first[l]!; p < net.lines.first[l + 1]! - 1; p++) {
              const ax = net.lines.x[p]!;
              const ay = net.lines.y[p]!;
              const dx = net.lines.x[p + 1]! - ax;
              const dy = net.lines.y[p + 1]! - ay;
              for (const mid of samples) {
                const u = Math.min(
                  1,
                  Math.max(
                    0,
                    ((mid[0] - ax) * dx + (mid[1] - ay) * dy) / (dx * dx + dy * dy || 1),
                  ),
                );
                const d =
                  Math.hypot(mid[0] - ax - u * dx, mid[1] - ay - u * dy) *
                  metresPerUnit(mid[1]);
                if (d < 3) return true;
              }
            }
            return false;
          });
          named++;
          if (!near) note(`leg ${i} "${leg.name}" is not where the line runs`);
        }
        if (i === 0 || Number.isNaN(from) || to - from < 1) return;
        // The turn into it is the way the line bends there, seen from the line alone.
        const before = path.legs[i - 1]!;
        const back = at(line, Math.max(0, from - Math.min(20, from - bounds[i - 1]!)));
        const here = at(line, from);
        const ahead = at(line, Math.min(total, from + Math.min(20, to - from)));
        void before;
        const ux = here[0] - back[0];
        const uy = here[1] - back[1];
        const vx = ahead[0] - here[0];
        const vy = ahead[1] - here[1];
        const bend = (Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy) * 180) / Math.PI;
        turns++;
        if (Math.abs(leg.turn - bend) > 5)
          note(
            `leg ${i} turns ${Math.round(leg.turn)} but the line bends ${Math.round(bend)}: ${JSON.stringify(path.legs.map((l) => [l.name, l.kind, Math.round(l.metres), Math.round(l.turn)]))} ${bounds.map(Math.round)}`,
          );
      });

      const say = plain_all(directions(en.corner.ways, f, path));
      steps += say.filter((s) => s.includes("steps")).length;
      if (say.length !== path.legs.length + 1)
        note("one sentence for each leg and one for the door");
      if (path.legs.length > 0 && !/^(Go |Take the steps)/.test(say[0]!))
        note(`starts with "${say[0]}"`);
      if (
        say.some(
          (s) => /[\u0001\u0002]/.test(s) || s.includes("undefined") || s.includes("NaN"),
        )
      )
        note(`unfinished sentence: ${say.join(" | ")}`);
    }
  }
  expect(bad).toEqual([]);
  expect(checked).toBe(WAYS * CITIES.length);
  expect(turns).toBeGreaterThan(100);
  expect(named).toBeGreaterThan(100);
  expect(steps).toBeGreaterThan(5);
}, 240_000);

const plain_all = (sentences: ReturnType<typeof directions>) => sentences.map(plain);
