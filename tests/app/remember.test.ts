import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forget, hasKept, keepChoices, readKept } from "../../src/app/remember.ts";
import type { CityInfo, State } from "../../src/app/state.ts";
import type { Store } from "../../src/app/store.ts";

const cities = ["paris", "lyon"].map((id) => ({ id, slug: id }) as CityInfo);

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

function fakeStore(initial: Partial<State>) {
  let state = {
    page: "map",
    city: "paris",
    minutes: 10,
    pace: 1.2,
    stepFree: false,
    free: false,
    baby: false,
    date: "2026-12-30",
    minute: 840,
    corner: null,
    ...initial,
  } as State;
  const listeners = new Set<() => void>();
  const store = {
    get: () => state,
    subscribe: (l: () => void) => (listeners.add(l), () => listeners.delete(l)),
  } as unknown as Store;
  return {
    store,
    set(patch: Partial<State>) {
      state = { ...state, ...patch };
      listeners.forEach((l) => l());
    },
  };
}

describe("what this device remembers", () => {
  let storage: ReturnType<typeof fakeStorage>;
  beforeEach(() => {
    storage = fakeStorage();
    vi.stubGlobal("window", { localStorage: storage });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("is the city, the minutes and the filters, and no position and no hour", () => {
    const f = fakeStore({
      city: "lyon",
      minutes: 5,
      stepFree: true,
      corner: { x: 1, y: 2 },
      minute: 1380,
    });
    keepChoices(f.store);
    const raw = [...storage.data.values()][0]!;
    expect(JSON.parse(raw)).toEqual({
      city: "lyon",
      minutes: 5,
      pace: 1.2,
      stepFree: true,
      free: false,
      baby: false,
    });
    expect(raw).not.toMatch(/corner|minute"|date|1380/);
    expect(readKept(cities)).toMatchObject({ city: "lyon", minutes: 5, stepFree: true });
  });

  it("follows the choices, and only on the map page", () => {
    const f = fakeStore({});
    keepChoices(f.store);
    f.set({ minutes: 3 });
    expect(readKept(cities)?.minutes).toBe(3);
    f.set({ page: "how", minutes: 15 });
    expect(readKept(cities)?.minutes).toBe(3);
  });

  it("is forgotten on request, and kept again once a choice changes", () => {
    const f = fakeStore({});
    keepChoices(f.store);
    expect(hasKept()).toBe(true);
    forget();
    expect(hasKept()).toBe(false);
    f.set({ date: "2026-12-31" });
    expect(hasKept()).toBe(false);
    f.set({ free: true });
    expect(readKept(cities)?.free).toBe(true);
  });

  it("is not believed when it is damaged or names a city the site does not have", () => {
    storage.setItem("minutes-to-go", "{{");
    expect(readKept(cities)).toBeNull();
    storage.setItem("minutes-to-go", JSON.stringify({ city: "atlantis", minutes: 5 }));
    expect(readKept(cities)).toBeNull();
    storage.setItem(
      "minutes-to-go",
      JSON.stringify({ city: "paris", minutes: 99, pace: 7, stepFree: "yes" }),
    );
    expect(readKept(cities)).toEqual({
      city: "paris",
      minutes: 10,
      pace: 1.2,
      stepFree: false,
      free: false,
      baby: false,
    });
  });

  it("works as before when the browser refuses storage", () => {
    vi.stubGlobal("window", {
      get localStorage(): never {
        throw new Error("denied");
      },
    });
    const f = fakeStore({});
    expect(() => keepChoices(f.store)).not.toThrow();
    f.set({ minutes: 2 });
    expect(readKept(cities)).toBeNull();
    expect(hasKept()).toBe(false);
    expect(() => forget()).not.toThrow();
  });
});
