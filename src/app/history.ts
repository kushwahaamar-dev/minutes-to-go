import { homeCity } from "./cities.ts";
import { readAddress, writeAddress, type Address } from "./address.ts";
import { readKept } from "./remember.ts";
import type { CityInfo } from "./state.ts";
import type { Store } from "./store.ts";

/**
 * "/" and paths that are no city open the city the device was last used on, with its minutes and
 * filters, or else the city of the phone's time zone. An address that names a city is taken as it is.
 */
function arrive(address: Address, cities: CityInfo[]): Address {
  if (address.page !== "map" || address.city !== null) return address;
  const kept = readKept(cities);
  if (!kept) return { ...address, city: homeCity(cities).id };
  return { ...address, ...kept };
}

/**
 * Keeps the address and the store the same thing. A change of city or page is a new entry
 * in the history, so the back button works; every other change replaces the entry.
 * A sheet that the visitor opens is one entry too (marked with `sheet` in the history state), so that the
 * back button closes it and nothing else. A sheet that an address opens (a link, back, forward, a reload)
 * lives in that entry and adds none: adding one would cut off the entries ahead of it. A link to one of our own pages is followed without
 * loading the page again.
 */
export function connectHistory(
  store: Store,
  cities: CityInfo[],
  today: (city: string) => string,
) {
  let replace = true;
  /** True while we ourselves go back over the entry of a sheet that was closed. */
  let stepping = false;
  const onSheet = () => history.state?.sheet === true;
  /** True while the sheet that is open came with the address of the entry we are on, and that entry is not a sheet's own (a reload of one keeps its mark). */
  let linked = false;

  const read = (path: string, hash: string) => {
    return arrive(readAddress(path, hash, cities, today), cities);
  };

  const stepBack = () => {
    if (stepping) return;
    stepping = true;
    history.back();
    // If there was nothing to go back to, no pop comes.
    setTimeout(() => (stepping = false), 500);
  };

  /**
   * The one place that rewrites the address of the entry we are on. Browsers allow only so many calls in
   * a few seconds (WebKit and Firefox throw), so while the clock is dragged or played the address is
   * written at most every 400 ms, and the last one always follows. A refusal never reaches the page.
   */
  let lastWrite = -Infinity;
  let waiting: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const writeNow = (url: string) => {
    lastWrite = performance.now();
    try {
      history.replaceState(history.state, "", url);
    } catch {
      // too many calls just now: the next one carries the same address
    }
  };
  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    if (waiting !== null) writeNow(waiting);
    waiting = null;
  };
  const rewrite = (url: string) => {
    const wait = 400 - (performance.now() - lastWrite);
    if (wait <= 0 && waiting === null) return writeNow(url);
    waiting = url;
    timer ??= setTimeout(flush, Math.max(0, wait));
  };
  addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });

  const sync = () => {
    const { path, hash } = writeAddress(store.get(), cities);
    const url = path + hash;
    const open = store.get().sheet !== null;
    if (!open) linked = false;
    if (onSheet() && !open) {
      if (path !== location.pathname) {
        // Another city or page. A sheet that is part of the address (a corner or a toilet) stays with the
        // entry we leave, and Back comes to it as it was. A sheet that is not (the cities, the menu) goes,
        // and its entry becomes the new page's.
        flush();
        const left = read(location.pathname, location.hash);
        if (left.corner === undefined && left.toilet === undefined)
          history.replaceState(null, "", url);
        else {
          history.replaceState({ sheet: true, left: true }, "", location.href);
          if (replace) history.replaceState(null, "", url);
          else history.pushState(null, "", url);
        }
      } else {
        // The sheet closed, and its entry goes with it.
        if (history.state.left) history.replaceState({ sheet: true }, "", location.href);
        stepBack();
      }
      return;
    }
    if (stepping) return;
    // Only the map writes the hash: on the other pages it is an anchor, and stays.
    const page = store.get().page;
    if (path !== location.pathname || (hash !== location.hash && page === "map")) {
      if (path === location.pathname) rewrite(url);
      else if (replace || onSheet()) {
        flush();
        history.replaceState(history.state, "", url);
      } else {
        flush();
        history.pushState(null, "", url);
      }
    }
    if (open && !onSheet() && !linked) {
      flush();
      history.pushState({ sheet: true }, "", url);
    }
  };

  const follow = (path: string, hash: string, as: "replace" | "push") => {
    replace = as === "replace";
    const address = read(path, hash);
    linked = (address.corner !== undefined || address.toilet !== undefined) && !onSheet();
    store.restore(address);
    sync();
    replace = false;
  };

  store.subscribe(sync);
  window.addEventListener("popstate", () => {
    clearTimeout(timer);
    timer = undefined;
    waiting = null;
    const open = store.get().sheet !== null;
    if (stepping) {
      stepping = false;
      sync();
    } else if (
      open &&
      !onSheet() &&
      !linked &&
      writeAddress(store.get(), cities).path === location.pathname
    ) {
      // Back from the entry of a sheet: close it, and keep the entry if another sheet is under it.
      // (An entry on another page is Forward from a corner that was left: it is followed below.)
      store.closeSheet();
      sync();
    } else if (!open && onSheet() && !history.state.left) {
      // Forward onto the entry of a sheet that is no longer there.
      stepBack();
    } else follow(location.pathname, location.hash, "replace");
  });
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
    if (url.hash && address.page === "how") {
      // The row of a city opens when a link points at it, and the anchor stays in the address.
      history.replaceState(history.state, "", url.pathname + url.hash);
      const target = document.querySelector(url.hash);
      if (target instanceof HTMLDetailsElement) target.open = true;
      target?.scrollIntoView();
    }
  });

  /** "/" and paths that are no city become the city's own address, without a new entry. */
  linked = store.get().sheet !== null && !onSheet();
  sync();
  replace = false;
}

export const firstAddress = (cities: CityInfo[], today: (city: string) => string) => {
  const address = arrive(
    readAddress(location.pathname, location.hash, cities, today),
    cities,
  );
  return { address, city: address.city ?? homeCity(cities).id };
};
