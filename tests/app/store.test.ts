import { describe, expect, it } from "vitest";
import { createStore, initialState, type Deps } from "../../src/app/store.ts";
import type { CityInfo } from "../../src/app/state.ts";
import type {
  CityList,
  Day,
  Engine,
  Here,
  Network,
  Path,
  Reach,
  Streets,
} from "../../src/core/types.ts";
import type { Coarse } from "../../src/city/index.ts";
import { Superseded } from "../../src/engine/index.ts";
import { LoadProblem } from "../../src/load/fetch.ts";

const city = (id: string, lon: number): CityInfo => ({
  id,
  slug: id,
  name: id,
  streets: "",
  list: "",
  lat: 45,
  lon,
});
const cities = [city("paris", 2.3), city("berlin", 13.4)];

/** Answers wait until the test lets them go, in whatever order it likes. */
function controlled<T>() {
  const waiting: { resolve: (v: T) => void; reject: (e: unknown) => void }[] = [];
  return {
    ask() {
      return new Promise<T>((resolve, reject) => waiting.push({ resolve, reject }));
    },
    waiting,
  };
}

type Load = Deps["load"];

function setup(today = "2026-12-23", minute = 840, load?: Load) {
  const reach = controlled<Reach>();
  const day = controlled<Day>();
  const here = controlled<Here>();
  const path = controlled<Path | null>();
  const loads: string[] = [];
  const engine: Engine = {
    load: async (_s, list) => ({ id: list.city }) as unknown as Network,
    open: async () => {
      throw new Error("the store asks Deps.load for the city, not the engine");
    },
    reach: () => reach.ask(),
    day: () => day.ask(),
    here: () => here.ask(),
    path: () => path.ask(),
  };
  const deps: Deps = {
    engine,
    cities,
    load:
      load ??
      (async (c) => {
        loads.push(c.id);
        return {
          streets: { city: c.id } as unknown as Streets,
          network: { id: c.id } as unknown as Network,
          list: { city: c.id } as unknown as CityList,
          savedOn: null,
        };
      }),
    moment: () => ({ date: today, minute }),
  };
  const store = createStore(
    deps,
    initialState(deps, { page: "map", city: "paris" }, "paris"),
  );
  return { store, reach, day, here, path, loads };
}

const settle = () => new Promise((r) => setTimeout(r, 0));
const answer = (n: number) => ({ count: { open: n } }) as unknown as Reach;

describe("the store and the engine", () => {
  it("loads the city and asks for reach and day, and nothing else", async () => {
    const t = setup();
    await settle();
    expect(t.store.get().status).toBe("ready");
    expect(t.reach.waiting).toHaveLength(1);
    expect(t.day.waiting).toHaveLength(1);
    expect(t.here.waiting).toHaveLength(0);
    expect(t.path.waiting).toHaveLength(0);
    t.reach.waiting[0]!.resolve(answer(5));
    await settle();
    expect(t.store.get().reach?.count.open).toBe(5);
  });

  it("never lets an old answer overwrite a newer one", async () => {
    const t = setup();
    await settle();
    t.store.setMinute(900);
    t.store.setMinute(960);
    await settle();
    expect(t.reach.waiting).toHaveLength(3);
    t.reach.waiting[2]!.resolve(answer(30));
    await settle();
    t.reach.waiting[1]!.resolve(answer(20));
    t.reach.waiting[0]!.resolve(answer(10));
    await settle();
    expect(t.store.get().reach?.count.open).toBe(30);
  });

  it("ignores Superseded and keeps the newer answer", async () => {
    const t = setup();
    await settle();
    t.store.setMinute(900);
    await settle();
    t.reach.waiting[0]!.reject(new Superseded());
    t.reach.waiting[1]!.resolve(answer(7));
    await settle();
    expect(t.store.get().reach?.count.open).toBe(7);
    expect(t.store.get().error).toBeNull();
  });

  it("reports an error that is not Superseded", async () => {
    const t = setup();
    await settle();
    t.reach.waiting[0]!.reject(new Error("worker died"));
    await settle();
    expect(t.store.get().error).toBe("worker died");
  });

  it("drops answers that belong to the city that was left", async () => {
    const t = setup();
    await settle();
    t.store.setCity("berlin");
    await settle();
    expect(t.store.get().reach).toBeNull();
    expect(t.loads).toEqual(["paris", "berlin"]);
    t.reach.waiting[0]!.resolve(answer(99));
    t.day.waiting[0]!.resolve({ date: "old" } as unknown as Day);
    await settle();
    expect(t.store.get().reach).toBeNull();
    expect(t.store.get().day).toBeNull();
    t.reach.waiting[1]!.resolve(answer(4));
    await settle();
    expect(t.store.get().reach?.count.open).toBe(4);
  });

  it("asks for the corner's day and the way once a corner and a toilet are chosen", async () => {
    const t = setup();
    await settle();
    t.store.chooseCorner({ x: 1, y: 2 });
    await settle();
    expect(t.store.get().sheet).toBe("corner");
    expect(t.here.waiting).toHaveLength(1);
    t.here.waiting[0]!.resolve({
      near: [{ toilet: 3 }, { toilet: 4 }],
    } as unknown as Here);
    await settle();
    expect(t.store.get().toilet).toBe(3);
    expect(t.path.waiting).toHaveLength(1);
    t.store.chooseToilet(4);
    await settle();
    expect(t.store.get().sheet).toBe("toilet");
    expect(t.path.waiting).toHaveLength(2);
    t.path.waiting[1]!.resolve({ metres: 9 } as unknown as Path);
    t.path.waiting[0]!.resolve({ metres: 1 } as unknown as Path);
    await settle();
    expect(t.store.get().path?.metres).toBe(9);
  });

  it("does not move a toilet the visitor picked when the clock moves", async () => {
    const t = setup();
    await settle();
    t.store.chooseCorner({ x: 1, y: 2 });
    await settle();
    t.here.waiting[0]!.resolve({ near: [{ toilet: 3 }] } as unknown as Here);
    await settle();
    t.store.chooseToilet(8);
    t.store.setMinute(1000);
    await settle();
    t.here.waiting[1]!.resolve({ near: [{ toilet: 3 }] } as unknown as Here);
    await settle();
    expect(t.store.get().toilet).toBe(8);
  });

  it("forgets the corner when its sheet is closed", async () => {
    const t = setup();
    await settle();
    t.store.chooseCorner({ x: 1, y: 2 });
    t.store.openSheet("find");
    t.store.closeSheet();
    expect(t.store.get().sheet).toBe("corner");
    t.store.closeSheet();
    expect(t.store.get()).toMatchObject({ sheet: null, corner: null, toilet: null });
  });
});

describe("what a corner's answer is for", () => {
  it("is kept with the answer, so the sheet never mixes an old answer with a new clock", async () => {
    const t = setup("2026-12-23", 840);
    await settle();
    t.store.chooseCorner({ x: 1, y: 2 });
    await settle();
    t.here.waiting[0]!.resolve({ near: [] } as unknown as Here);
    await settle();
    expect(t.store.get().hereFor).toMatchObject({
      moment: { date: "2026-12-23", minute: 840 },
      need: { minutes: 10 },
    });
    t.store.setMinute(1380);
    t.store.setMinutes(5);
    await settle();
    // Until the new answer comes, the old one says what it was for.
    expect(t.store.get().here).not.toBeNull();
    expect(t.store.get().hereFor).toMatchObject({
      moment: { minute: 840 },
      need: { minutes: 10 },
    });
    // Two questions were asked; only the newest answer is kept.
    t.here.waiting[1]!.resolve({ near: [] } as unknown as Here);
    t.here.waiting[2]!.resolve({ near: [] } as unknown as Here);
    await settle();
    expect(t.store.get().hereFor).toMatchObject({
      moment: { minute: 1380 },
      need: { minutes: 5 },
    });
  });

  it("is forgotten with the corner", async () => {
    const t = setup();
    await settle();
    t.store.chooseCorner({ x: 1, y: 2 });
    await settle();
    t.here.waiting[0]!.resolve({ near: [] } as unknown as Here);
    await settle();
    t.store.closeSheet();
    expect(t.store.get()).toMatchObject({ here: null, hereFor: null });
  });

  it("opens the city sheet and closes it back to nothing", () => {
    const t = setup();
    t.store.openSheet("city");
    expect(t.store.get().sheet).toBe("city");
    t.store.closeSheet();
    expect(t.store.get().sheet).toBeNull();
  });
});

describe("a city that is slow, wrong or left", () => {
  const files = (id: string) => ({
    streets: { city: id } as unknown as Streets,
    network: { id } as unknown as Network,
    list: { city: id } as unknown as CityList,
    savedOn: null,
  });

  it("shows the rough city first and drops it when the whole one is in", async () => {
    let coarse!: (c: Coarse) => void;
    let done!: () => void;
    const t = setup("2026-12-23", 840, (c, _signal, onCoarse) => {
      coarse = onCoarse;
      return new Promise((resolve) => (done = () => resolve(files(c.id))));
    });
    await settle();
    coarse({ city: "paris" } as unknown as Coarse);
    expect(t.store.get()).toMatchObject({ status: "loading", coarse: { city: "paris" } });
    done();
    await settle();
    expect(t.store.get()).toMatchObject({ status: "ready", coarse: null });
    coarse({ city: "late" } as unknown as Coarse);
    expect(t.store.get().coarse).toBeNull();
  });

  it("stops the download of a city that was left, and ignores what it had to say", async () => {
    const signals: AbortSignal[] = [];
    const finish = new Map<string, () => void>();
    const t = setup("2026-12-23", 840, (c, signal) => {
      signals.push(signal);
      return new Promise((resolve) => finish.set(c.id, () => resolve(files(c.id))));
    });
    await settle();
    t.store.setCity("berlin");
    expect(signals.map((s) => s.aborted)).toEqual([true, false]);
    finish.get("paris")!();
    await settle();
    expect(t.store.get().status).toBe("loading");
    finish.get("berlin")!();
    await settle();
    expect(t.store.get()).toMatchObject({ status: "ready", city: "berlin" });
    expect(t.store.get().list?.city).toBe("berlin");
  });

  it("says what went wrong and tries again when asked", async () => {
    let tries = 0;
    const t = setup("2026-12-23", 840, async (c) => {
      if (++tries === 1) throw new LoadProblem("cut", "7 of 90 bytes");
      return files(c.id);
    });
    await settle();
    expect(t.store.get()).toMatchObject({ status: "failed", problem: "cut" });
    t.store.retry();
    expect(t.store.get()).toMatchObject({ status: "loading", problem: null });
    await settle();
    expect(t.store.get()).toMatchObject({ status: "ready", problem: null });
  });
});

describe("the clock and the two weeks", () => {
  it("follows the present until the visitor moves the clock", () => {
    const t = setup();
    expect(t.store.get().follow).toBe(true);
    t.store.setMinute(1300);
    expect(t.store.get()).toMatchObject({ follow: false, minute: 1300 });
    t.store.now();
    expect(t.store.get()).toMatchObject({ follow: true, minute: 840 });
  });

  it("takes dates from today to thirteen days on, and no others", () => {
    const t = setup();
    t.store.setDate("2026-12-22");
    expect(t.store.get().date).toBe("2026-12-23");
    t.store.setDate("2027-01-06");
    expect(t.store.get().date).toBe("2026-12-23");
    t.store.setDate("2027-01-05");
    expect(t.store.get().date).toBe("2027-01-05");
  });

  it("works out the darkness from the sun at the city, date and minute", () => {
    const t = setup();
    t.store.setMinute(12 * 60);
    expect(t.store.get().dark).toBe(0);
    t.store.setMinute(23 * 60);
    expect(t.store.get().dark).toBe(1);
    expect(t.store.get().sun.set).toBeGreaterThan(t.store.get().sun.rise);
  });

  it("clamps minutes to the day", () => {
    const t = setup();
    t.store.setMinute(5000);
    expect(t.store.get().minute).toBe(1439);
    t.store.setMinute(-4);
    expect(t.store.get().minute).toBe(0);
  });
});
