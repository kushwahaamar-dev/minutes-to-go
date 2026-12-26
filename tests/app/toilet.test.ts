import { describe, expect, it } from "vitest";
import { readAddress, writeAddress } from "../../src/app/address.ts";
import { createStore, initialState, type Deps } from "../../src/app/store.ts";
import type { CityInfo } from "../../src/app/state.ts";
import type { CityList, Engine, Network, Streets } from "../../src/core/types.ts";

const paris: CityInfo = {
  id: "paris",
  slug: "paris",
  name: "Paris",
  streets: "",
  list: "",
  lat: 48.8,
  lon: 2.3,
};
const cities = [paris];
const today = () => "2026-12-23";
const network = {
  toilets: [{ id: "paris-a" }, { id: "osm:n/42" }, { id: "paris-c" }],
} as unknown as Network;

function setup(hash: string) {
  const engine = {
    load: async () => network,
    open: async () => ({ streets: {} as Streets, network }),
    reach: () => new Promise(() => undefined),
    day: () => new Promise(() => undefined),
    here: () => new Promise(() => undefined),
    path: () => new Promise(() => undefined),
  } as unknown as Engine;
  const deps: Deps = {
    engine,
    cities,
    load: async () => ({
      streets: {} as Streets,
      network,
      list: { city: "paris" } as unknown as CityList,
      savedOn: null,
    }),
    moment: () => ({ date: today(), minute: 840 }),
  };
  const address = readAddress("/paris", hash, cities, today);
  const store = createStore(deps, initialState(deps, address, "paris"));
  return { store, address };
}
const settle = () => new Promise((r) => setTimeout(r, 0));

describe("a toilet in the address", () => {
  it("is read, and anything that is not an id is left out", () => {
    expect(readAddress("/paris", "#toilet=paris-a", cities, today).toilet).toBe(
      "paris-a",
    );
    expect(readAddress("/paris", "#toilet=osm:n/42", cities, today).toilet).toBe(
      "osm:n/42",
    );
    for (const junk of ["", "a b", "<x>", "a".repeat(121), "%00"])
      expect(
        readAddress("/paris", "#toilet=" + junk, cities, today).toilet,
      ).toBeUndefined();
  });

  it("is written while its card is open, and not while a corner's sheet is", () => {
    const { store } = setup("");
    return (async () => {
      await settle();
      store.chooseToilet(1);
      expect(writeAddress(store.get(), cities).hash).toBe("#toilet=osm:n/42");
      store.chooseCorner({ x: 5, y: 6 });
      expect(writeAddress(store.get(), cities).hash).toBe("#at=5,6");
    })();
  });

  it("opens its card when the city has loaded, and stays in the address meanwhile", async () => {
    const { store } = setup("#at=5,6&toilet=paris-c");
    expect(store.get().sheet).toBe("toilet");
    expect(store.get().toilet).toBeNull();
    expect(writeAddress(store.get(), cities).hash).toBe("#at=5,6&toilet=paris-c");
    await settle();
    expect(store.get().toilet).toBe(2);
    expect(store.get().want).toBeNull();
    expect(writeAddress(store.get(), cities).hash).toBe("#at=5,6&toilet=paris-c");
  });

  it("is dropped quietly when the city does not have it", async () => {
    const { store } = setup("#toilet=nowhere");
    await settle();
    expect(store.get().sheet).toBeNull();
    expect(writeAddress(store.get(), cities).hash).toBe("");
  });

  it("is found at once when the city is already there (back and forward)", async () => {
    const { store } = setup("");
    await settle();
    store.restore(readAddress("/paris", "#toilet=paris-a", cities, today));
    expect(store.get()).toMatchObject({ sheet: "toilet", toilet: 0, want: null });
    store.restore(readAddress("/paris", "", cities, today));
    expect(store.get().sheet).toBeNull();
  });

  it("is forgotten when the visitor does something else before the city is in", async () => {
    const { store } = setup("#toilet=paris-a");
    store.closeSheet();
    await settle();
    expect(store.get()).toMatchObject({ sheet: null, toilet: null, want: null });
  });
});
