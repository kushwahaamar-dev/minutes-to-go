import { closestCity } from "./cities.ts";
import { readAddress, writeAddress } from "./address.ts";
import type { CityInfo } from "./state.ts";
import type { Store } from "./store.ts";

/**
 * Keeps the address and the store the same thing. A change of city or page is a new entry
 * in the history, so the back button works; every other change replaces the entry.
 * A link to one of our own pages is followed without loading the page again.
 */
export function connectHistory(
  store: Store,
  cities: CityInfo[],
  today: (city: string) => string,
) {
  let replace = true;

  const read = (path: string, hash: string) => {
    const address = readAddress(path, hash, cities, today);
    if (address.page === "map" && address.city === null)
      address.city = closestCity(cities).id;
    return address;
  };

  const sync = () => {
    const { path, hash } = writeAddress(store.get(), cities);
    if (path === location.pathname && hash === location.hash) return;
    if (replace || path === location.pathname)
      history.replaceState(null, "", path + hash);
    else history.pushState(null, "", path + hash);
  };

  const follow = (path: string, hash: string, as: "replace" | "push") => {
    replace = as === "replace";
    store.restore(read(path, hash));
    sync();
    replace = false;
  };

  store.subscribe(sync);
  window.addEventListener("popstate", () =>
    follow(location.pathname, location.hash, "replace"),
  );
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey)
      return;
    const link = (e.target as Element).closest?.("a");
    if (!link || link.target || link.hasAttribute("download")) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname === "/numbers.json") return;
    const address = readAddress(url.pathname, url.hash, cities, today);
    const known = address.page !== "map" || address.city !== null || url.pathname === "/";
    if (!known) return;
    e.preventDefault();
    follow(url.pathname, url.hash, "push");
    if (url.hash && address.page === "how")
      document.querySelector(url.hash)?.scrollIntoView();
  });

  /** "/" and paths that are no city become the city's own address, without a new entry. */
  sync();
  replace = false;
}

export const firstAddress = (cities: CityInfo[], today: (city: string) => string) => {
  const address = readAddress(location.pathname, location.hash, cities, today);
  const city = address.city ?? closestCity(cities).id;
  return { address, city };
};
