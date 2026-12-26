import { DEFAULT_MINUTES, MINUTES, PACE, type CityInfo, type State } from "./state.ts";
import type { Store } from "./store.ts";

/**
 * What this device keeps so that the page can open where it was left: the city, the minutes and the
 * filters, and nothing about where the visitor is or at what hour. A browser that refuses storage keeps nothing and
 * the page works as it did.
 */
const KEY = "minutes-to-go";

export interface Kept {
  city: string;
  minutes: number;
  pace: number;
  stepFree: boolean;
  free: boolean;
  baby: boolean;
}

const keptOf = (s: Pick<State, keyof Kept>): Kept => ({
  city: s.city,
  minutes: s.minutes,
  pace: s.pace,
  stepFree: s.stepFree,
  free: s.free,
  baby: s.baby,
});

/** Storage as the browser gives it, or nothing when it is refused (a private window, a full disk, a policy). */
function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** What was kept, as far as it can be trusted: a city the site has, minutes it offers, yes or no for the rest. */
export function readKept(cities: CityInfo[]): Kept | null {
  try {
    const raw = storage()?.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<Record<keyof Kept, unknown>>;
    const city = cities.find((c) => c.id === v.city)?.id;
    if (!city) return null;
    return {
      city,
      minutes: (MINUTES as readonly number[]).includes(v.minutes as number)
        ? (v.minutes as number)
        : DEFAULT_MINUTES,
      pace: v.pace === PACE.slow ? PACE.slow : PACE.normal,
      stepFree: v.stepFree === true,
      free: v.free === true,
      baby: v.baby === true,
    };
  } catch {
    return null;
  }
}

export function hasKept(): boolean {
  try {
    return storage()?.getItem(KEY) != null;
  } catch {
    return false;
  }
}

/** What the choices say now, as written; set once the store is known. */
let present: () => string = () => "";
let last = "";

/** Forgets what is kept. Nothing is kept again until a choice changes. */
export function forget() {
  last = present();
  try {
    storage()?.removeItem(KEY);
  } catch {
    // nothing was kept that we could remove
  }
}

/** Keeps the choices on the map page whenever one of them changes. */
export function keepChoices(store: Store) {
  present = () => JSON.stringify(keptOf(store.get()));
  const write = () => {
    if (store.get().page !== "map") return;
    const text = present();
    if (text === last) return;
    last = text;
    try {
      storage()?.setItem(KEY, text);
    } catch {
      // refused: the page works without
    }
  };
  write();
  store.subscribe(write);
}
