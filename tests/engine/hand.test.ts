import { describe, expect, test } from "vitest";
import { FAR, type Need, type Toilet } from "../../src/core/types.ts";
import { createEngine } from "../../src/engine/engine.ts";
import { metresPerUnit } from "../../src/engine/geo.ts";
import { everyDay, hours, list, season, toilet } from "../helpers.ts";
import { ORIGIN, streetsOf, unproject } from "../town.ts";

const scale = metresPerUnit(ORIGIN[1]);
/** A point this many metres east and north of the origin, in map units. */
const at = (east: number, north: number): [number, number] => [
  Math.round(ORIGIN[0] + east / scale),
  Math.round(ORIGIN[1] - north / scale),
];

const need: Need = { minutes: 5, pace: 1.2, stepFree: false, free: false, baby: false };
const moment = { date: "2027-03-10", minute: 12 * 60 }; // a Wednesday, no holiday in Paris
const open24 = hours([season(everyDay(0, 24))]);

function door(
  id: string,
  east: number,
  north: number,
  extra: Partial<Toilet> = {},
): Toilet {
  const [lon, lat] = unproject(...at(east, north));
  return toilet(open24, { id, lon, lat, ...extra });
}

/** Joints 0 to 3, 100 m apart on one straight street. Line kinds: 0 street, 3 steps. */
function street(
  kinds = [0, 0, 0],
  ground: Parameters<typeof streetsOf>[2] = [],
  mapped: Toilet[] = [],
) {
  const joints = [0, 1, 2, 3].map((i) => at(i * 100, 0));
  const lines = kinds.map((kind, i) => ({
    a: i,
    b: i + 1,
    kind,
    pts: [joints[i]!, joints[i + 1]!],
    metres: 100,
  }));
  return streetsOf(joints, lines, ground, mapped);
}

async function load(streets: ReturnType<typeof street>, toilets: Toilet[]) {
  const engine = createEngine();
  const net = await engine.load(streets, list("paris", toilets, "2027-03-01"));
  return { engine, net };
}

describe("joining toilets to streets", () => {
  test("a toilet 10 m off the street cuts it in two", async () => {
    const { net } = await load(street(), [door("a", 150, 10)]);
    expect(net.lines.a.length).toBe(4);
    expect(net.joints.x.length).toBe(5);
    expect(net.joint[0]).toBe(4);
    expect(net.spur[0]).toBeCloseTo(10, 1);
    const total = net.lines.metres.reduce((s, m) => s + m, 0);
    expect(total).toBeCloseTo(300, 3);
    const pieces = Array.from(net.lines.metres).filter(
      (_, i) => net.lines.a[i] === 1 || net.lines.b[i] === 2,
    );
    expect(pieces.map((m) => Math.round(m))).toEqual([50, 50]);
  });

  test("a toilet beyond 60 m has no joint, and one at 59 m has", async () => {
    const { net } = await load(street(), [door("far", 150, 61), door("near", 50, 59)]);
    expect(net.joint[0]).toBe(-1);
    expect(net.joint[1]).toBeGreaterThanOrEqual(0);
  });

  test("a toilet on a street's end uses the joint, without cutting", async () => {
    const { net } = await load(street(), [door("end", 100, 5)]);
    expect(net.joint[0]).toBe(1);
    expect(net.lines.a.length).toBe(3);
  });

  test("a toilet that is also on a second street is reached from both", async () => {
    // The street at y = 0, and 30 m north of it a quay that does not meet it.
    const low = [0, 1, 2, 3].map((i) => at(i * 100, 0));
    const high = [0, 1, 2, 3].map((i) => at(i * 100, 30));
    const joints = [...low, ...high];
    const lines = [0, 1, 2, 4, 5, 6].map((a) => ({
      a,
      b: a + 1,
      kind: 0,
      pts: [joints[a]!, joints[a + 1]!],
      metres: 100,
    }));
    const streets = streetsOf(joints, lines, [], []);
    streets.names = ["", "Quai Haut"];
    streets.lines.name.fill(1, 3);
    const one = await load(streets, [door("a", 150, 10)]);
    const two = await load(streets, [door("a", 150, 10, { alsoOn: "Quai Haut" })]);
    const from = async ({ engine }: typeof one, joint: number) =>
      (await engine.reach(moment, need)).open[joint]! / 10;
    expect(await from(one, 1)).toBeCloseTo(60, 0);
    expect(await from(one, 5)).toBe(FAR / 10);
    expect(await from(two, 1)).toBeCloseTo(60, 0);
    // 50 m along the quay, 30 m down to the street, 10 m to the door
    expect(await from(two, 5)).toBeCloseTo(90, 0);
    expect(two.net.lines.a.length).toBe(6 + 2 + 1);
  });

  test("two toilets at the same spot share one cut", async () => {
    const { net } = await load(street(), [door("a", 150, 10), door("b", 150, 10)]);
    expect(net.joint[0]).toBe(net.joint[1]);
    expect(net.joints.x.length).toBe(5);
  });

  test("never across water: the farther street on its own side wins", async () => {
    // Two streets: y = 0 (joints 0 to 3) and the door at y = 30 with a river at y = 15 between.
    const river = Int32Array.from([
      ...at(-50, 14),
      ...at(400, 14),
      ...at(400, 17),
      ...at(-50, 17),
    ]);
    const { net } = await load(street([0, 0, 0], [{ kind: "water", rings: [river] }]), [
      door("across", 150, 30),
      door("same", 150, 10),
    ]);
    expect(net.joint[0]).toBe(-1);
    expect(net.joint[1]).toBeGreaterThanOrEqual(0);
  });

  test("never across a road cars only: a toilet on the far side gets no joint", async () => {
    // A parkway along y = 20, between the street (y = 0) and the doors.
    const parkway = {
      first: Uint32Array.from([0, 2]),
      x: Int32Array.from([at(-50, 20)[0], at(400, 20)[0]]),
      y: Int32Array.from([at(-50, 20)[1], at(400, 20)[1]]),
    };
    const base = street();
    const streets = { ...base, barriers: parkway };
    const { net } = await load(streets, [
      door("own side", 150, 10),
      door("across", 150, 30),
    ]);
    expect(net.joint[0]).toBeGreaterThanOrEqual(0);
    expect(net.joint[1]).toBe(-1);
  });

  test("OpenStreetMap toilets within 40 m of a listed one are the same toilet", async () => {
    const osmNear = door("osm-near", 152, 12, { from: "osm" });
    const osmFar = door("osm-far", 250, 10, { from: "osm" });
    const { net } = await load(street([0, 0, 0], [], [osmNear, osmFar]), [
      door("a", 150, 10),
    ]);
    expect(net.toilets.map((t) => t.id)).toEqual(["a", "osm-far"]);
  });
});

describe("reach", () => {
  test("distances along the street, in decimetres", async () => {
    const { engine, net } = await load(street(), [door("a", 100, 0)]);
    const r = await engine.reach(moment, need);
    expect(net.joint[0]).toBe(1);
    expect(Array.from(r.open.slice(0, 4))).toEqual([1000, 0, 1000, 2000]);
    expect(Array.from(r.unsure.slice(0, 4))).toEqual([FAR, FAR, FAR, FAR]);
    expect(r.count).toEqual({ open: 1, unsure: 0, shut: 0, out: 0 });
  });

  test("five minutes is 360 m at the usual pace and 240 m at a slow one", async () => {
    const { engine } = await load(street(), [door("a", 0, 0)]);
    const fast = await engine.reach(moment, need);
    expect(Array.from(fast.open.slice(0, 4))).toEqual([0, 1000, 2000, 3000]);
    expect(fast.metres.open).toBeCloseTo(300, 1);
    const near = await engine.reach(moment, { ...need, minutes: 2 });
    expect(near.open[1]).toBe(1000); // 144 m: 100 m is reached, 200 m is not
    expect(near.open[2]).toBe(FAR);
    const slow = await engine.reach(moment, { ...need, pace: 0.8 });
    expect(slow.open[2]).toBe(2000);
    expect(slow.open[3]).toBe(FAR);
    expect(slow.metres.open).toBeCloseTo(240, 1);
  });

  test("a toilet's own spur counts, and the part of the street it covers", async () => {
    const { engine } = await load(street(), [door("a", 150, 50)]);
    const r = await engine.reach(moment, { ...need, minutes: 2 }); // 144 m
    // 50 m to the street, then 94 m left each way along the street
    expect([r.open[1], r.open[2]]).toEqual([1000, 1000]);
    expect(r.metres.open).toBeCloseTo(94 * 2, 0);
  });

  test("unsure toilets light their own tier, never the open one", async () => {
    const { engine } = await load(street(), [door("a", 0, 0, { access: "customers" })]);
    const r = await engine.reach(moment, need);
    expect(Array.from(r.open.slice(0, 4))).toEqual([FAR, FAR, FAR, FAR]);
    expect(Array.from(r.unsure.slice(0, 3))).toEqual([0, 1000, 2000]);
    expect(r.metres.open).toBe(0);
    expect(r.metres.unsure).toBeCloseTo(300, 1);
    expect(r.metres.all).toBeCloseTo(300, 1);
    expect(r.states).toEqual(["unsure"]);
  });

  test("street that both an open and an unsure toilet could light counts once, as open", async () => {
    const { engine } = await load(street(), [
      door("o", 0, 0),
      door("u", 100, 0, { access: "ask" }),
    ]);
    const r = await engine.reach(moment, { ...need, minutes: 2 }); // 144 m
    // open covers 0 to 144 m, the unsure one 0 to 244 m, so 100 m are lit by the unsure one alone
    expect(r.metres.open).toBeCloseTo(144, 0);
    expect(r.metres.unsure).toBeCloseTo(100, 0);
  });

  test("shut, out and urinal-only toilets light nothing and urinals are not counted", async () => {
    const night = hours([season(everyDay(20, 23))]);
    const { engine } = await load(street(), [
      door("shut", 0, 0, { hours: night }),
      door("out", 100, 0, { working: false }),
      door("urinal", 200, 0, { urinalOnly: true }),
    ]);
    const r = await engine.reach(moment, need);
    expect(r.open.every((d) => d === FAR) && r.unsure.every((d) => d === FAR)).toBe(true);
    expect(r.count).toEqual({ open: 0, unsure: 0, shut: 1, out: 1 });
  });

  test("a step-free walk does not use the steps, and a toilet that is not step-free is left out", async () => {
    const { engine } = await load(street([0, 3, 0]), [door("a", 0, 0)]);
    const any = await engine.reach(moment, need);
    expect(any.open[3]).toBe(3000);
    const free = await engine.reach(moment, { ...need, stepFree: true });
    expect(Array.from(free.open.slice(0, 4))).toEqual([0, 1000, FAR, FAR]);
    expect(free.metres.open).toBeCloseTo(100, 1);
    const none = await createEngine();
    await none.load(
      street(),
      list(
        "paris",
        [door("a", 0, 0, { stepFree: false }), door("b", 300, 0, { stepFree: null })],
        "2027-03-01",
      ),
    );
    const r = await none.reach(moment, { ...need, stepFree: true });
    expect(r.count).toEqual({ open: 0, unsure: 1, shut: 0, out: 0 });
    expect(r.open.every((d) => d === FAR)).toBe(true);
    expect(r.unsure[3]).toBe(0);
  });

  test("a corner says that the list is silent about steps, not that the hours are", async () => {
    const { engine } = await load(street(), [
      door("a", 100, 0, { stepFree: null }),
      door("b", 300, 0, { stepFree: true }),
    ]);
    const h = await engine.here(...at(0, 0), moment, {
      ...need,
      minutes: 10,
      stepFree: true,
    });
    const a = h.near.find((n) => n.state === "unsure");
    expect(a?.silent).toBe("stepFree");
    expect(h.near.find((n) => n.state === "open")?.silent).toBeUndefined();
  });

  test("a toilet that shuts soon lights only what gets there in time", async () => {
    const until18 = hours([season(everyDay(8, 18))]);
    const { engine } = await load(street(), [door("a", 0, 0, { hours: until18 })]);
    const early = await engine.reach({ ...moment, minute: 17 * 60 + 50 }, need);
    expect(Array.from(early.open.slice(0, 4))).toEqual([0, 1000, 2000, 3000]);
    // Three minutes are left: 216 m at the usual pace.
    const late = await engine.reach({ ...moment, minute: 17 * 60 + 57 }, need);
    expect(late.count).toEqual({ open: 1, unsure: 0, shut: 0, out: 0 });
    expect(late.metres.open).toBeCloseTo(216, 1);
    expect(late.open[2]).not.toBe(FAR);
    expect(late.open[3]).toBe(FAR);
    // What is left at a joint is what the street beyond it can still use.
    expect(3600 - late.open[2]!).toBe(160);
    const slow = await engine.reach(
      { ...moment, minute: 17 * 60 + 57 },
      { ...need, pace: 0.8 },
    );
    expect(slow.metres.open).toBeCloseTo(144, 1);
  });

  test("open now and hours not known on arrival is hours not known", async () => {
    const thenUnsure = hours([{ ...season(everyDay(8, 18)), outside: "unsure" }]);
    const { engine } = await load(street(), [door("a", 0, 0, { hours: thenUnsure })]);
    const r = await engine.reach({ ...moment, minute: 17 * 60 + 58 }, need);
    expect(r.metres.open).toBeCloseTo(144, 1);
    expect(r.metres.unsure).toBeCloseTo(156, 1);
    expect(r.unsure[3]).toBe(3000);
  });

  test("closing at midnight counts the same as closing at any other hour", async () => {
    const untilMidnight = hours([season(everyDay(8, 24))]);
    const { engine } = await load(street(), [door("a", 0, 0, { hours: untilMidnight })]);
    const r = await engine.reach({ ...moment, minute: 1438 }, need);
    expect(r.metres.open).toBeCloseTo(144, 1);
    const always = await load(street(), [door("a", 0, 0)]);
    const all = await always.engine.reach({ ...moment, minute: 1438 }, need);
    expect(all.metres.open).toBeCloseTo(300, 1);
  });

  test("a list a year old lights nothing", async () => {
    const engine = createEngine();
    await engine.load(street(), list("paris", [door("a", 0, 0)], "2026-01-01"));
    const r = await engine.reach(moment, need);
    expect(r.states).toEqual(["unsure"]);
    expect(r.open[0]).toBe(FAR);
  });

  test("the moment asked for is the moment answered, and the answer repeats", async () => {
    const { engine } = await load(street(), [door("a", 0, 0)]);
    const a = await engine.reach(moment, need);
    const b = await engine.reach(moment, need);
    expect(a.moment).toEqual(moment);
    expect(Array.from(a.open)).toEqual(Array.from(b.open));
    expect(a.metres).toEqual(b.metres);
  });
});

describe("a corner of the city", () => {
  const toilets = () => [
    door("close-unsure", 0, 5, { access: "ask" }),
    door("open-near", 200, 5),
    door("open-far", 300, 5),
    door("shut", 100, 5, { hours: hours([season(everyDay(20, 23))]) }),
  ];

  test("nearest first, open ones however far and unsure ones only when nearer", async () => {
    const { engine } = await load(street(), toilets());
    const h = await engine.here(...at(0, 0), moment, { ...need, minutes: 1 });
    expect(h.joint).toBe(0);
    expect(h.near.map((n) => [n.toilet, n.state])).toEqual([
      [0, "unsure"],
      [1, "open"],
      [2, "open"],
    ]);
    expect(h.near[1]!.metres).toBeCloseTo(205, 0);
    expect(h.near[1]!.until).toBeNull();
  });

  test("an open toilet nearer than the unsure one leaves it out", async () => {
    const { engine } = await load(street(), toilets());
    const h = await engine.here(...at(200, 0), moment, need);
    expect(h.near[0]!.toilet).toBe(1);
    expect(h.near.some((n) => n.state === "unsure")).toBe(false);
  });

  test("the day of this corner in quarter hours", async () => {
    const evening = hours([season(everyDay(8, 12))]);
    const { engine } = await load(street(), [
      door("morning", 0, 5, { hours: evening }),
      door("later", 50, 5, { access: "ask", hours: open24 }),
    ]);
    const h = await engine.here(...at(0, 0), moment, need);
    expect(h.day[8 * 4]).toBe(2);
    expect(h.day[12 * 4 - 1]).toBe(2);
    expect(h.day[12 * 4]).toBe(1); // only the unsure one is left
    expect(h.day[0]).toBe(1);
    const nothing = await engine.here(...at(300, 0), moment, { ...need, minutes: 2 });
    expect(nothing.day.every((v) => v === 0)).toBe(true);
  });

  test("until: when an open toilet shuts", async () => {
    const day = hours([season(everyDay(8, 20))]);
    const { engine } = await load(street(), [door("a", 0, 5, { hours: day })]);
    const h = await engine.here(...at(0, 0), moment, need);
    expect(h.near[0]!.until).toBe(20 * 60);
  });

  test("one that shuts before you get there is marked, and rows keep the order of distance", async () => {
    const until18 = hours([season(everyDay(8, 18))]);
    const { engine } = await load(street(), [
      door("shuts", 200, 0, { hours: until18 }),
      door("stays", 300, 0),
    ]);
    // 200 m is 2.8 minutes, and 2 are left.
    const h = await engine.here(...at(0, 0), { ...moment, minute: 17 * 60 + 58 }, need);
    expect(h.near.map((n) => [n.toilet, n.late])).toEqual([
      [0, true],
      [1, false],
    ]);
    const before = await engine.here(...at(0, 0), { ...moment, minute: 17 * 60 }, need);
    expect(before.near.map((n) => [n.toilet, n.late])).toEqual([
      [0, false],
      [1, false],
    ]);
  });

  test("the corner's day ends when setting out no longer gets you there", async () => {
    const until = hours([season(everyDay(8, 18))]);
    const { engine } = await load(street([0, 0, 0]), [
      door("a", 300, 0, { hours: until }),
    ]);
    // 300 m at the slow pace is 6.25 minutes: 17:45 is in time, and so is every quarter before it.
    const h = await engine.here(...at(0, 0), moment, { ...need, minutes: 10, pace: 0.8 });
    expect(h.day[8 * 4]).toBe(2);
    expect(h.day[18 * 4 - 1]).toBe(2);
    expect(h.day[18 * 4]).toBe(0);
    const soon = hours([season(everyDay(8, 17 + 50 / 60))]);
    const other = await load(street(), [door("b", 300, 0, { hours: soon })]);
    const g = await other.engine.here(...at(0, 0), moment, {
      ...need,
      minutes: 10,
      pace: 0.8,
    });
    // Shut at 17:50: whoever sets out at 17:45 is there at 17:51.
    expect(g.day[17 * 4 + 2]).toBe(2);
    expect(g.day[17 * 4 + 3]).toBe(0);
  });

  test("the way to the door", async () => {
    const { engine, net } = await load(street([0, 0, 0]), [door("a", 250, 20)]);
    const p = await engine.path(...at(0, 0), 0, need);
    expect(p).not.toBeNull();
    expect(p!.steps).toBe(false);
    expect(p!.metres).toBeCloseTo(250 + 20, 0);
    const pts = Array.from(p!.points);
    expect(pts.slice(0, 2)).toEqual(at(0, 0));
    expect(pts.slice(-2)).toEqual(at(250, 20));
    expect(net.toilets).toHaveLength(1);
  });

  test("the way to the door uses steps unless asked not to, and may not exist", async () => {
    const { engine } = await load(street([0, 3, 0]), [door("a", 300, 0)]);
    const p = await engine.path(...at(0, 0), 0, need);
    expect(p!.steps).toBe(true);
    expect(await engine.path(...at(0, 0), 0, { ...need, stepFree: true })).toBeNull();
  });
});

describe("the day on the clock", () => {
  test("open and unsure toilets at each quarter hour, and the holiday", async () => {
    const engine = createEngine();
    await engine.load(
      street(),
      list(
        "paris",
        [
          door("a", 0, 0, { hours: hours([season(everyDay(8, 20))]) }),
          door("b", 100, 0),
          door("c", 200, 0, { access: "ask" }),
        ],
        "2027-03-01",
      ),
    );
    const d = await engine.day("2027-03-10", need);
    expect([d.open[0], d.unsure[0]]).toEqual([1, 1]);
    expect([d.open[32], d.unsure[32]]).toEqual([2, 1]);
    expect([d.open[80], d.unsure[80]]).toEqual([1, 1]);
    expect(d.open).toHaveLength(96);
    expect(d.holiday).toBeNull();
    expect((await engine.day("2027-05-01", need)).holiday).toBe("Labour Day");
  });
});
