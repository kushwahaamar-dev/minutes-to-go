import {
  FAR,
  type CityList,
  type Day,
  type Engine,
  type Here,
  type Moment,
  type Near,
  type Need,
  type Network,
  type Path,
  type Reach,
  type State,
  type Streets,
  type Toilet,
  type Without,
} from "../core/types.ts";
import { addDays, holidayName, nextChange, state } from "../hours/index.ts";
import { streetName } from "../core/streetName.ts";
import { TOO_FAR, walkMinutes } from "../core/walk.ts";
import { metresPerUnit, project } from "./geo.ts";
import { Graph, STEPS, Walker } from "./graph.ts";
import { buildNetwork } from "./network.ts";
import { Places } from "./places.ts";
import { startable, type Starts } from "./starts.ts";
import { MAX_DM, TableBuilder, type Table } from "./tables.ts";
import { legsOf } from "./ways.ts";

/** How long a slice of background work may take before the worker looks at its messages. */
const SLICE_MS = 6;

/** Runs `fn` after the messages already waiting; unlike a timer it is not held back by nesting. */
function afterMessages(fn: () => void): void {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => {
    port1.close();
    fn();
  };
  port2.postMessage(null);
}
/** Rows in a corner's list, of which at most this many are late or unsure ones that are nearer than the first open one. */
const NEAR_ROWS = 5;
const NEAR_OTHER = 2;

interface Loaded {
  net: Network;
  list: CityList;
  graph: Graph;
  walker: Walker;
  places: Places;
  /** The streets' names, as `Lines.name` indexes them. */
  names: readonly string[];
  /** Index 0: any street. Index 1: no steps. */
  tables: [Table | null, Table | null];
  /** Per kind of walk, the joints a walk may begin at. Made when a corner first asks. */
  starts: [Starts | null, Starts | null];
  background: [TableBuilder | null, TableBuilder | null];
  /** Total street length in metres. */
  length: number;
  states: { key: string; value: State[] } | null;
}

/** How a toilet counts for what this person asked for, or null when it does not count at all. */
function view(t: Toilet, s: State, need: Need): State | null {
  if (t.urinalOnly) return null;
  let result = s;
  for (const [wanted, has] of [
    [need.stepFree, t.stepFree],
    [need.free, t.free],
    [need.baby, t.baby],
  ] as const) {
    if (!wanted) continue;
    if (has === false) return null;
    if (has === null && result === "open") result = "unsure";
  }
  return result;
}

/** The filter that makes a toilet with known hours "unsure": its list says nothing about it. */
function silentOn(t: Toilet, s: State, need: Need): Found["silent"] {
  if (s !== "open") return undefined;
  return (["stepFree", "free", "baby"] as const).find((f) => need[f] && t[f] === null);
}

/** Decimetres walked in this many minutes. */
const walked = (minutes: number, need: Need) => Math.round(minutes * 60 * need.pace * 10);

const limitDm = (need: Need) => Math.min(MAX_DM, walked(need.minutes, need));

/** This many minutes on, past midnight if need be. */
function later(moment: Moment, minutes: number): Moment {
  const minute = moment.minute + minutes;
  return minute < 1440
    ? { date: moment.date, minute }
    : { date: addDays(moment.date, 1), minute: minute - 1440 };
}

/** There is a toilet, and the list does not say that it is shut. */
const maybe = (s: State | null) => s === "open" || s === "unsure";

/**
 * For somebody who sets out at this moment: how many minutes the toilet goes on being listed as
 * open, and how many until the list says that it is shut. Neither looks further than `within`.
 */
function lasting(
  toilet: Toilet,
  moment: Moment,
  list: CityList,
  need: Need,
  within: number,
): { open: number; maybe: number } {
  const out = { open: 0, maybe: 0 };
  let opened = true;
  for (let gone = 0; gone < within;) {
    const at = later(moment, gone);
    const s = view(toilet, state(toilet, at, list), need);
    if (!maybe(s)) break;
    const until = nextChange(toilet, at, list, within - gone);
    gone = until === null ? within : gone + until - at.minute;
    if (s !== "open") opened = false;
    if (opened) out.open = gone;
    out.maybe = gone;
  }
  return out;
}

interface Found {
  toilet: number;
  dm: number;
  state: State;
  until: number | null;
  late: boolean;
  silent?: "stepFree" | "free" | "baby";
}

/** How far from the place asked about another street may be and still be tried, in metres. */
const ALSO_METRES = 60;
/** How many streets that are cut off from each other are tried, at most. */
const ALSO_TRIED = 4;

const startsFor = (l: Loaded, steps: boolean): Starts =>
  (l.starts[steps ? 1 : 0] ??= startable(l.net, steps));

/** The joint a walk from this place begins at: the nearest one from which one can get anywhere. */
function startAt(l: Loaded, x: number, y: number, steps: boolean): number {
  const joint = l.places.nearest(x, y, startsFor(l, steps).allowed);
  return joint >= 0 ? joint : l.places.nearest(x, y);
}

/**
 * Where a walk from this place may begin, the best guess first, and then, for the case that
 * the first reaches nothing within the minutes, the nearest joint of each other piece of street
 * that lies within a few metres of the place: a street across a fence may reach what this one
 * does not.
 */
function startsAt(l: Loaded, x: number, y: number, steps: boolean): number[] {
  const first = startAt(l, x, y, steps);
  if (first < 0) return [];
  const { piece } = startsFor(l, steps);
  const seen = new Set([piece[first]!]);
  const found = [first];
  for (const j of l.places.within(x, y, ALSO_METRES / metresPerUnit(y))) {
    if (found.length > ALSO_TRIED) break;
    if (seen.has(piece[j]!)) continue;
    seen.add(piece[j]!);
    found.push(j);
  }
  return found;
}

/**
 * The toilets that count, in the order a walk from `joint` meets them, until `want` open ones
 * that can be reached in time are found and the walk is past `reachDm`: those and the ones that
 * are late or unsure, each nearest first.
 */
function scan(
  l: Loaded,
  joint: number,
  moment: Moment,
  need: Need,
  states: State[],
  want: number,
  reachDm: number,
): { opens: Found[]; others: Found[] } {
  const { net, walker, places } = l;
  const opens: Found[] = [];
  const others: Found[] = [];
  let kth = Infinity;
  walker.go(joint, 0, 2 ** 30, need.stepFree, (j, dm) => {
    for (const t of places.at(j)) {
      const v = view(net.toilets[t]!, states[t]!, need);
      if (v === null || !maybe(v)) continue;
      const total = dm + Math.round(net.spur[t]! * 10);
      const until = nextChange(net.toilets[t]!, moment, l.list);
      const late =
        v === "open" && until !== null && total > walked(until - moment.minute, need);
      const silent =
        v === "unsure" ? silentOn(net.toilets[t]!, states[t]!, need) : undefined;
      const found: Found = {
        toilet: t,
        dm: total,
        state: v,
        until,
        late,
        ...(silent ? { silent } : {}),
      };
      if (v === "open" && !late) {
        opens.push(found);
        if (opens.length >= want) {
          kth = opens.map((f) => f.dm).sort((p, q) => p - q)[want - 1]!;
        }
      } else others.push(found);
    }
    return dm >= Math.max(kth, reachDm);
  });
  opens.sort((p, q) => p.dm - q.dm);
  others.sort((p, q) => p.dm - q.dm);
  return { opens, others };
}

/** The nearest toilet listed as open that there is without one of the filters, the one that gives the nearest. */
function withoutFilter(
  l: Loaded,
  x: number,
  y: number,
  moment: Moment,
  need: Need,
  states: State[],
): Without | null {
  let best: Without | null = null;
  for (const filter of ["stepFree", "free", "baby"] as const) {
    if (!need[filter]) continue;
    const looser = { ...need, [filter]: false };
    const joint = startAt(l, x, y, looser.stepFree);
    if (joint < 0) continue;
    const found = scan(l, joint, moment, looser, states, 1, 0).opens[0];
    if (found && (!best || found.dm / 10 < best.metres))
      best = { filter, toilet: found.toilet, metres: found.dm / 10 };
  }
  return best;
}

/** The engine, with its work done on whichever thread calls it. */
export function createEngine(): Engine {
  let L: Loaded | null = null;
  let generation = 0;

  const loaded = (): Loaded => {
    if (!L) throw new Error("The engine has no city yet: call load first");
    return L;
  };

  const statesAt = (l: Loaded, moment: Moment): State[] => {
    const key = `${moment.date}|${moment.minute}`;
    if (l.states?.key !== key) {
      l.states = { key, value: l.net.toilets.map((t) => state(t, moment, l.list)) };
    }
    return l.states.value;
  };

  /** The table for this kind of walk, built now if there is none that reaches far enough. */
  const tableFor = (l: Loaded, steps: boolean, radius: number): Table => {
    const v = steps ? 1 : 0;
    const have = l.tables[v];
    if (have && have.radius >= radius) return have;
    let builder = l.background[v];
    if (!builder || builder.radius < radius) {
      builder = new TableBuilder(l.net, l.walker, steps, radius);
      l.background[v] = null;
    }
    builder.run(Infinity);
    l.background[v] = null;
    l.tables[v] = builder.table();
    return l.tables[v]!;
  };

  /** After an answer, widens the tables to the full 15 minutes while nobody is asking for anything. */
  const widen = (l: Loaded, v: 0 | 1): void => {
    if (l.background[v] || (l.tables[v] && l.tables[v]!.radius >= MAX_DM)) return;
    const mine = generation;
    const builder = new TableBuilder(l.net, l.walker, v === 1, MAX_DM);
    l.background[v] = builder;
    const slice = () => {
      if (mine !== generation || l.background[v] !== builder) return;
      builder.run(SLICE_MS);
      if (builder.done) {
        l.tables[v] = builder.table();
        l.background[v] = null;
      } else afterMessages(slice);
    };
    afterMessages(slice);
  };

  return {
    async load(streets: Streets, list: CityList): Promise<Network> {
      generation++;
      // The old city's tables are given back before the new one is built, not after.
      L = null;
      const net = buildNetwork(streets, list);
      const graph = new Graph(net);
      let length = 0;
      for (const m of net.lines.metres) length += m;
      L = {
        net,
        list,
        graph,
        walker: new Walker(graph),
        places: new Places(net),
        names: streets.names.map(streetName),
        starts: [null, null],
        tables: [null, null],
        background: [null, null],
        length,
        states: null,
      };
      return net;
    },

    async reach(moment: Moment, need: Need): Promise<Reach> {
      const l = loaded();
      const { net } = l;
      const lim = limitDm(need);
      const table = tableFor(l, need.stepFree, lim);
      const states = statesAt(l, moment);
      const n = net.joints.x.length;
      const open = new Uint16Array(n).fill(FAR);
      const unsure = new Uint16Array(n).fill(FAR);
      const count = { open: 0, unsure: 0, shut: 0, out: 0 };
      for (let t = 0; t < net.toilets.length; t++) {
        const v = view(net.toilets[t]!, states[t]!, need);
        if (v === null) continue;
        count[v]++;
        if (!maybe(v) || net.joint[t]! < 0) continue;
        const light = (into: Uint16Array, minutes: number) => {
          const far = Math.min(lim, walked(minutes, need));
          const cut = lim - far;
          for (let k = table.first[t]!, end = table.first[t + 1]!; k < end; k++) {
            const d = table.dist[k]!;
            if (d > far) break;
            const j = table.joint[k]!;
            if (d + cut < into[j]!) into[j] = d + cut;
          }
        };
        const stays = lasting(net.toilets[t]!, moment, l.list, need, need.minutes);
        if (v === "open") light(open, stays.open);
        if (stays.maybe > stays.open) light(unsure, stays.maybe);
      }
      const metres = { open: 0, unsure: 0, all: l.length };
      const { a, b, metres: len } = net.lines;
      for (let i = 0; i < a.length; i++) {
        const oa = Math.max(0, lim - open[a[i]!]!);
        const ob = Math.max(0, lim - open[b[i]!]!);
        const ua = Math.max(oa, lim - unsure[a[i]!]!);
        const ub = Math.max(ob, lim - unsure[b[i]!]!);
        if ((ua === 0 && ub === 0) || (need.stepFree && net.lines.kind[i] === STEPS))
          continue;
        const m = len[i]!;
        const byOpen = Math.min(m, (oa + ob) / 10);
        metres.open += byOpen;
        metres.unsure += Math.min(m, (ua + ub) / 10) - byOpen;
      }
      widen(l, need.stepFree ? 1 : 0);
      return { moment, open, unsure, states, count, metres };
    },

    async day(date: string, need: Need): Promise<Day> {
      const l = loaded();
      const open = new Uint16Array(96);
      const unsure = new Uint16Array(96);
      for (let q = 0; q < 96; q++) {
        const moment = { date, minute: q * 15 };
        const states = statesAt(l, moment);
        for (let t = 0; t < states.length; t++) {
          const v = view(l.net.toilets[t]!, states[t]!, need);
          if (v === "open") open[q]!++;
          else if (v === "unsure") unsure[q]!++;
        }
      }
      return { date, open, unsure, holiday: holidayName(l.list, date) };
    },

    async here(x: number, y: number, moment: Moment, need: Need): Promise<Here> {
      const l = loaded();
      const { net, walker, places } = l;
      const starts = startsAt(l, x, y, need.stepFree);
      let joint = starts[0] ?? -1;
      if (joint < 0) {
        return {
          joint,
          off: 0,
          because: null,
          near: [],
          within: null,
          without: null,
          day: new Uint8Array(96),
        };
      }
      const states = statesAt(l, moment);
      const reachDm = walked(need.minutes, need);
      let { opens, others } = scan(l, joint, moment, need, states, NEAR_ROWS, reachDm);
      // A street across a fence that has one within the minutes is better than this one that has none.
      for (const other of opens[0] && opens[0].dm <= reachDm ? [] : starts.slice(1)) {
        const found = scan(l, other, moment, need, states, NEAR_ROWS, reachDm);
        if (
          found.opens.length > 0 &&
          (opens.length === 0 || found.opens[0]!.dm < opens[0]!.dm)
        ) {
          joint = other;
          ({ opens, others } = found);
        }
      }

      const far = (f: Found) => walkMinutes(f.dm / 10, need.pace) > TOO_FAR;
      const first = opens[0]?.dm ?? Infinity;
      const nearer = others.filter((f) => f.dm < first && !far(f)).slice(0, NEAR_OTHER);
      const near: Near[] = [...nearer, ...opens.filter((f, i) => i === 0 || !far(f))]
        .slice(0, NEAR_ROWS)
        .map(({ dm, ...f }) => ({ ...f, metres: dm / 10 }));

      const inTime = opens.filter((f) => f.dm <= reachDm);
      const last = Math.max(
        ...inTime.map((f) =>
          f.until === null ? Infinity : f.until - walkMinutes(f.dm / 10, need.pace),
        ),
      );
      const within = inTime.length > 0 ? { last: last === Infinity ? null : last } : null;

      const reachable: { toilet: Toilet; minutes: number }[] = [];
      const lim = limitDm(need);
      walker.go(joint, 0, lim, need.stepFree);
      for (let k = 0; k < walker.reached; k++) {
        for (const t of places.at(walker.order[k]!)) {
          const dm = walker.distance(walker.order[k]!) + Math.round(net.spur[t]! * 10);
          if (dm <= lim)
            reachable.push({ toilet: net.toilets[t]!, minutes: dm / walked(1, need) });
        }
      }
      const day = new Uint8Array(96);
      for (let q = 0; q < 96 && reachable.length > 0; q++) {
        const at = { date: moment.date, minute: q * 15 };
        for (const { toilet, minutes } of reachable) {
          // Somebody standing at the door still needs it to be open this minute.
          const stays = lasting(toilet, at, l.list, need, Math.max(1, minutes));
          if (stays.open >= minutes && stays.open > 0) {
            day[q] = 2;
            break;
          }
          if (stays.maybe >= minutes && stays.maybe > 0) day[q] = 1;
        }
      }

      const raw = places.nearest(x, y);
      const because =
        raw === joint
          ? null
          : need.stepFree && startAt(l, x, y, false) === raw
            ? "steps"
            : "island";
      const off =
        Math.hypot(net.joints.x[joint]! - x, net.joints.y[joint]! - y) * metresPerUnit(y);
      const without =
        opens.length === 0 || far(opens[0]!)
          ? withoutFilter(l, x, y, moment, need, states)
          : null;
      return { joint, off, because, near, within, without, day };
    },

    async path(x: number, y: number, toilet: number, need: Need): Promise<Path | null> {
      const l = loaded();
      const { net, walker } = l;
      const target = net.joint[toilet];
      if (target === undefined || target < 0) return null;
      let start = -1;
      for (const from of startsAt(l, x, y, need.stepFree)) {
        walker.go(from, 0, 2 ** 30, need.stepFree, (j) => j === target);
        if (walker.order[walker.reached - 1] === target) {
          start = from;
          break;
        }
      }
      if (start < 0) return null;

      const route: number[] = [];
      let steps = false;
      for (let j = target; walker.entered(j) >= 0;) {
        const line = walker.entered(j);
        route.push(line);
        j = net.lines.a[line] === j ? net.lines.b[line]! : net.lines.a[line]!;
      }
      route.reverse();
      const xs: number[] = [net.joints.x[start]!];
      const ys: number[] = [net.joints.y[start]!];
      let at = start;
      for (const line of route) {
        const { first, x: lx, y: ly, a, kind } = net.lines;
        const forward = a[line] === at;
        const from = first[line]!;
        const to = first[line + 1]! - 1;
        for (
          let p = forward ? from + 1 : to - 1;
          forward ? p <= to : p >= from;
          p += forward ? 1 : -1
        ) {
          xs.push(lx[p]!);
          ys.push(ly[p]!);
        }
        at = forward ? net.lines.b[line]! : a[line]!;
        if (kind[line] === STEPS) steps = true;
      }
      const [dx, dy] = project(net.toilets[toilet]!.lon, net.toilets[toilet]!.lat);
      xs.push(dx);
      ys.push(dy);
      const points = new Int32Array(xs.length * 2);
      xs.forEach((px, i) => {
        points[2 * i] = px;
        points[2 * i + 1] = ys[i]!;
      });
      const { legs, door } = legsOf(net, l.names, start, route, { x: dx, y: dy });
      return {
        points,
        metres: walker.distance(target) / 10 + net.spur[toilet]!,
        steps,
        legs,
        door,
      };
    },
  };
}
