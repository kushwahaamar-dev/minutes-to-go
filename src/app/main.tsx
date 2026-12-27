import { render } from "preact";
import cities from "virtual:cities";
import { createClient } from "../engine/index.ts";
import { now } from "../hours/index.ts";
import { Frame } from "./Frame.tsx";
import { afterFirstPicture, afterLit } from "../load/idle.ts";
import { loadCity } from "./files.ts";
import { connectHistory, firstAddress } from "./history.ts";
import { keepChoices } from "./remember.ts";
import { keepTitle } from "./title.ts";
import { createStore, initialState, type Deps } from "./store.ts";
import { fromBrowser } from "../words/choose.ts";
import { loadWords } from "../words/languages.ts";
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
const first = firstAddress(cities, today);
const { city } = first;
// The address names a language, or the browser's list says which one to start in.
const lang = first.address.lang ?? fromBrowser(navigator.languages);
await loadWords(lang);
const store = createStore(deps, initialState(deps, { ...first.address, lang }, city));
connectHistory(store, cities, today);
keepChoices(store);
keepTitle(store);
setInterval(store.tick, 30_000);

/** The first picture is up: the streets are lit, or there will be none. */
const settled = () => {
  const s = store.get();
  return s.page !== "map" || s.status === "failed" || s.reach !== null;
};
const afterwards = () => {
  const s = store.get();
  const run = () => afterFirstPicture(store.get().streets?.names ?? []);
  if (s.page !== "map" || s.status === "failed") run();
  else afterLit(run);
};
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
