import { render } from "preact";
import cities from "virtual:cities";
import { createClient } from "../engine/index.ts";
import { now } from "../hours/index.ts";
import { Frame } from "./Frame.tsx";
import { afterFirstPicture } from "../load/idle.ts";
import { loadCity } from "./files.ts";
import { connectHistory, firstAddress } from "./history.ts";
import { createStore, initialState, type Deps } from "./store.ts";
import { StoreContext } from "./useStore.ts";
import "../look/base.css";

const engine = createClient();
const deps: Deps = {
  engine,
  cities,
  load: (city, signal, onCoarse) => loadCity(city, signal, onCoarse, engine),
  moment: (city) => now(city),
};

const today = (city: string) => now(city).date;
const { address, city } = firstAddress(cities, today);
const store = createStore(deps, initialState(deps, address, city));
connectHistory(store, cities, today);
setInterval(store.tick, 30_000);

/** The first picture is up: the streets are lit, or there will be none. */
const settled = () => {
  const s = store.get();
  return s.page !== "map" || s.status === "failed" || s.reach !== null;
};
const afterwards = () => afterFirstPicture(store.get().streets?.names ?? []);
if (settled()) afterwards();
else {
  const stop = store.subscribe(() => {
    if (!settled()) return;
    stop();
    afterwards();
  });
}

render(
  <StoreContext.Provider value={store}>
    <Frame />
  </StoreContext.Provider>,
  document.getElementById("app")!,
);
