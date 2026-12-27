import { loadWords } from "../words/languages.ts";
import type { Coarse } from "../city/index.ts";
import { metresPerUnit } from "../city/geometry.ts";
import type { Engine, Here, Lang, Moment, Network, Streets } from "../core/types.ts";
import { Superseded } from "../engine/index.ts";
import { darkness, sunTimes } from "../light/index.ts";
import { dayNumber, addDays } from "../hours/index.ts";
import { silentFilters, type Filter as FilterKey } from "../filters/counts.ts";
import { LoadProblem } from "../load/fetch.ts";
import type { Address } from "./address.ts";
import type { Loaded } from "./files.ts";
import {
  DAYS_AHEAD,
  DEFAULT_MINUTES,
  MINUTES,
  PACE,
  needOf,
  type CityInfo,
  type Corner,
  type Page,
  type Sheet,
  type State,
} from "./state.ts";

export interface Deps {
  engine: Engine;
  cities: CityInfo[];
  /**
   * Fetches a city's two files, the only requests the page makes after it has loaded, and has the
   * engine make the city of them. Gives the rough city to `onCoarse` as soon as the first part of the
   * street file is in.
   */
  load(
    city: CityInfo,
    signal: AbortSignal,
    onCoarse: (coarse: Coarse) => void,
  ): Promise<Loaded>;
  /** The city's own clock. */
  moment(city: string): Moment;
}

export type Filter = FilterKey;

export interface Store {
  get(): State;
  subscribe(listener: () => void): () => void;
  /** Takes over everything an address says, as the back button does. A city it leaves open stays as it is. */
  restore(address: Address): void;
  setPage(page: Page): void;
  setLang(lang: Lang): void;
  /** Tries the city's files again after they failed. */
  retry(): void;
  setCity(city: string): void;
  setMinutes(minutes: number): void;
  setSlow(slow: boolean): void;
  setFilter(filter: Filter, on: boolean): void;
  setDate(date: string): void;
  setMinute(minute: number): void;
  /** Follow the present again. */
  now(): void;
  /** Called every so often so that a clock that follows the present keeps up. */
  tick(): void;
  chooseCorner(corner: Corner): void;
  chooseToilet(toilet: number): void;
  openSheet(sheet: "find" | "city" | "menu" | "filters" | "share"): void;
  /** Closes the sheet. Closing a corner forgets the corner. */
  closeSheet(): void;
}

type Keys = (keyof State)[];
const NEED: Keys = ["minutes", "pace", "stepFree", "free", "baby"];
const MOMENT: Keys = ["date", "minute"];
/** What the visitor chooses: the notice about an address that was not a page goes when one of these changes. */
const CHOSEN: Keys = ["page", "city", ...NEED, "corner", "sheet"];

/** What an address chooses, with everything it leaves out at its default. */
function choices(deps: Deps, address: Address, city: string) {
  const present = deps.moment(city);
  return {
    page: address.page,
    city,
    minutes: address.minutes ?? DEFAULT_MINUTES,
    pace: address.pace ?? PACE.normal,
    stepFree: address.stepFree ?? false,
    free: address.free ?? false,
    baby: address.baby ?? false,
    dropped: [] as Filter[],
    lang: address.lang ?? ("en" as const),
    follow: address.date === undefined && address.minute === undefined,
    date: address.date ?? present.date,
    minute: address.minute ?? present.minute,
    today: present.date,
    corner: address.corner ?? null,
    lost: address.unknown ?? null,
    toilet: null,
    want: address.toilet ?? null,
    sheet: address.toilet
      ? ("toilet" as const)
      : address.corner
        ? ("corner" as const)
        : null,
  };
}

/** The state before anything is known: what the address says, in `city`, with nothing loaded. */
export function initialState(deps: Deps, address: Address, city: string): State {
  return {
    ...choices(deps, address, city),
    dark: 0,
    sun: { rise: 0, set: 0 },
    status: "loading",
    error: null,
    problem: null,
    streets: null,
    coarse: null,
    list: null,
    savedOn: null,
    network: null,
    reach: null,
    day: null,
    here: null,
    hereFor: null,
    path: null,
  };
}

/** A filter that the city's list says nothing about is not asked for. What was left out is named, so that the page says so once. */
function withoutSilent(
  network: Network,
  s: Pick<State, Filter>,
): Pick<State, Filter | "dropped"> {
  const dropped = silentFilters(network.toilets).filter((f) => s[f]);
  const off = Object.fromEntries(dropped.map((f) => [f, false]));
  return { stepFree: s.stepFree, free: s.free, baby: s.baby, ...off, dropped };
}

/** How far from a street a corner of a link may be and still be taken: a corner in the sea is dropped. */
const STREET_METRES = 1000;

function farFromStreets(streets: Streets, c: Corner): boolean {
  const { x, y } = streets.joints ?? {};
  if (!x || !y || x.length === 0) return false;
  let nearest = Infinity;
  for (let i = 0; i < x.length; i++) {
    const d = Math.hypot(x[i]! - c.x, y[i]! - c.y);
    if (d < nearest) nearest = d;
  }
  return nearest * metresPerUnit(c.y) > STREET_METRES;
}

/** A corner of a link that is nowhere near a street is dropped, with its sheet. */
function withoutLostCorner(streets: Streets, s: State): Partial<State> {
  if (s.corner === null || s.corner.located || !farFromStreets(streets, s.corner))
    return {};
  return {
    corner: null,
    toilet: null,
    here: null,
    hereFor: null,
    path: null,
    sheet: null,
  };
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** How far from the start of the walk a tap may land before the corner moves there. */
const SNAP_METRES = 15;

/**
 * The store is the only part that talks to the engine. It asks for reach, day, here and path
 * whenever what they depend on changes, keeps the newest answer of each kind and drops any
 * that arrives after a newer question was asked, or after the city changed.
 */
export function createStore(deps: Deps, first: State): Store {
  let state = first;
  const listeners = new Set<() => void>();
  /** Bumped when a question is asked: only the answer to the latest one is kept. */
  const asked = { reach: 0, day: 0, here: 0, path: 0 };
  let cityRun = 0;
  let loading: string | null = null;
  let fetching: AbortController | null = null;
  /** True when the visitor picked the toilet, so a new corner does not change it. */
  let pinned = false;

  /** Forgets everything in flight for the city that was left, and stops its downloads. */
  function leaveCity() {
    cityRun++;
    loading = null;
    fetching?.abort();
    fetching = null;
    asked.reach++;
    asked.day++;
    asked.here++;
    asked.path++;
  }

  const cityOf = (id: string) => deps.cities.find((c) => c.id === id)!;

  function withLight(s: State): State {
    const c = cityOf(s.city);
    const sun = sunTimes({ city: c.id, lat: c.lat, lon: c.lon }, s.date);
    return { ...s, sun, dark: darkness(s.minute, sun) };
  }

  state = withLight(first);

  function update(patch: Partial<State>) {
    const before = state;
    let next = { ...state, ...patch };
    if (before.lost && CHOSEN.some((k) => k in patch && patch[k] !== before[k]))
      next.lost = null;
    if (
      next.city !== before.city ||
      next.date !== before.date ||
      next.minute !== before.minute
    )
      next = withLight(next);
    state = next;
    react(before, next);
    for (const l of [...listeners]) l();
  }

  const changed = (a: State, b: State, keys: Keys) => keys.some((k) => a[k] !== b[k]);

  function react(before: State, now: State) {
    if (now.page === "map" && (before.page !== "map" || before.city !== now.city))
      void ensureCity();
    const network = now.network;
    if (!network) return;
    const fresh = network !== before.network;
    if (fresh || changed(before, now, [...MOMENT, ...NEED])) void askReach();
    if (fresh || changed(before, now, ["date", ...NEED])) void askDay();
    if (now.corner) {
      if (fresh || changed(before, now, ["corner", ...MOMENT, ...NEED])) void askHere();
    } else if (before.corner) {
      asked.here++;
      asked.path++;
    }
    if (fresh || changed(before, now, ["corner", "toilet", ...NEED])) void askPath();
  }

  /** The toilet an address asked for, now that the city is here. One that is not in the city is dropped. */
  function foundToilet(
    network: Network,
    want: string | null,
    corner: Corner | null,
  ): Partial<State> {
    if (want === null) return {};
    const found = network.toilets.findIndex((t) => t.id === want);
    if (found >= 0) return { toilet: found, want: null };
    return { want: null, sheet: corner ? "corner" : null };
  }

  async function ensureCity() {
    const id = state.city;
    if (state.network && state.list?.city === id) return;
    if (loading === id) return;
    loading = id;
    const run = ++cityRun;
    const mine = (fetching = new AbortController());
    try {
      const { streets, network, list, savedOn } = await deps.load(
        cityOf(id),
        mine.signal,
        (coarse) => {
          if (run === cityRun && !state.network) update({ coarse });
        },
      );
      if (run !== cityRun) return;
      loading = null;
      update({
        ...withoutLostCorner(streets, state),
        streets,
        list,
        network,
        savedOn,
        coarse: null,
        status: "ready",
        error: null,
        problem: null,
        ...withoutSilent(network, state),
        ...foundToilet(network, state.want, state.corner),
      });
    } catch (e) {
      if (run !== cityRun || e instanceof Superseded) return;
      loading = null;
      update({
        status: "failed",
        error: message(e),
        problem: e instanceof LoadProblem ? e.problem : "damaged",
      });
    }
  }

  /** Runs a question and keeps the answer only if it is still the newest of its kind. */
  async function ask<T>(
    kind: keyof typeof asked,
    question: () => Promise<T>,
    keep: (answer: T) => Partial<State>,
  ) {
    const token = ++asked[kind];
    const run = cityRun;
    try {
      const answer = await question();
      if (token !== asked[kind] || run !== cityRun) return;
      update(keep(answer));
    } catch (e) {
      if (e instanceof Superseded || token !== asked[kind] || run !== cityRun) return;
      update({ error: message(e) });
    }
  }

  const askReach = () =>
    ask(
      "reach",
      () => deps.engine.reach({ date: state.date, minute: state.minute }, needOf(state)),
      (reach) => ({ reach }),
    );

  const askDay = () =>
    ask(
      "day",
      () => deps.engine.day(state.date, needOf(state)),
      (day) => ({ day }),
    );

  function askHere() {
    const corner = state.corner!;
    const moment = { date: state.date, minute: state.minute };
    const need = needOf(state);
    return ask(
      "here",
      () => deps.engine.here(corner.x, corner.y, moment, need),
      (here) => {
        if (state.corner !== corner) return {};
        const nearest =
          here.near.find((n) => n.state === "open" && !n.late) ?? here.near[0];
        const chosen = pinned ? state.toilet : (nearest?.toilet ?? null);
        return {
          here,
          hereFor: { moment, need },
          toilet: chosen,
          ...onStreet(corner, here),
        };
      },
    );
  }

  /**
   * The corner stands where the walk begins. A finger that was well away from it (in a river, or
   * on a street that leads nowhere) is moved there, and the corner remembers how far it was.
   */
  function onStreet(corner: Corner, here: Here): Partial<State> {
    const joints = state.network?.joints;
    if (!joints || here.joint < 0 || !(here.off > SNAP_METRES)) return {};
    return {
      corner: {
        ...corner,
        x: joints.x[here.joint]!,
        y: joints.y[here.joint]!,
        moved: { metres: here.off, because: here.because },
      },
    };
  }

  function askPath() {
    const { corner, toilet } = state;
    if (!corner || toilet === null) {
      asked.path++;
      if (state.path) update({ path: null });
      return Promise.resolve();
    }
    return ask(
      "path",
      () => deps.engine.path(corner.x, corner.y, toilet, needOf(state)),
      (path) => (state.corner === corner && state.toilet === toilet ? { path } : {}),
    );
  }

  const windowOf = (city: string) => {
    const today = deps.moment(city).date;
    return { first: today, last: addDays(today, DAYS_AHEAD) };
  };
  const inWindow = (date: string, city: string) => {
    const w = windowOf(city);
    return dayNumber(date) >= dayNumber(w.first) && dayNumber(date) <= dayNumber(w.last);
  };

  /** A moment that is not on the clock any more because the city changed, or midnight passed. */
  function clampMoment(city: string, follow: boolean, date: string, minute: number) {
    const present = deps.moment(city);
    if (follow || !inWindow(date, city))
      return { date: present.date, minute: follow ? present.minute : minute };
    return { date, minute };
  }

  const ownSheets: (Sheet | null)[] = ["find", "city", "menu", "filters", "share"];

  const store: Store = {
    get: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    restore(address) {
      const city = address.city ?? state.city;
      const moved = city !== state.city;
      pinned = address.toilet !== undefined;
      if (moved) leaveCity();
      const next = choices(deps, address, city);
      const lost =
        !moved && state.streets
          ? withoutLostCorner(state.streets, { ...state, ...next })
          : {};
      update({
        ...next,
        ...lost,
        ...(moved ? gone() : { here: null, hereFor: null, path: null }),
        ...(!moved && state.network
          ? {
              ...withoutSilent(state.network, next),
              ...foundToilet(
                state.network,
                next.want,
                "corner" in lost ? null : next.corner,
              ),
            }
          : {}),
      });
    },

    retry() {
      loading = null;
      update({ status: "loading", error: null, problem: null });
      void ensureCity();
    },

    setLang: (lang) => void loadWords(lang).then(() => update({ lang })),

    setPage(page) {
      update({ page, sheet: null, want: null });
    },

    setCity(city) {
      if (city === state.city) return;
      leaveCity();
      pinned = false;
      const moment = clampMoment(city, state.follow, state.date, state.minute);
      update({
        city,
        ...moment,
        today: deps.moment(city).date,
        corner: null,
        toilet: null,
        want: null,
        sheet: null,
        ...gone(),
      });
    },

    setMinutes(minutes) {
      if ((MINUTES as readonly number[]).includes(minutes)) update({ minutes });
    },
    setSlow: (slow) => update({ pace: slow ? PACE.slow : PACE.normal }),
    setFilter(filter, on) {
      const silent =
        on && !!state.network && silentFilters(state.network.toilets).includes(filter);
      if (silent) return;
      const { corner } = state;
      // What was said about a corner that was moved for steps is not true of the same corner without them.
      if (filter === "stepFree" && corner?.moved) {
        const { moved: _gone, ...rest } = corner;
        update({ [filter]: on, corner: rest, dropped: [] });
      } else update({ [filter]: on, dropped: [] });
    },

    setDate(date) {
      if (inWindow(date, state.city)) update({ date, follow: false });
    },
    setMinute(minute) {
      update({ minute: Math.min(1439, Math.max(0, Math.round(minute))), follow: false });
    },
    now() {
      const present = deps.moment(state.city);
      update({ ...present, today: present.date, follow: true });
    },
    tick() {
      const present = deps.moment(state.city);
      if (state.follow) update({ ...present, today: present.date });
      // A moment the visitor chose stays that moment when midnight passes, even if its day is now yesterday.
      else if (present.date !== state.today) update({ today: present.date });
    },

    chooseCorner(corner) {
      pinned = false;
      update({
        corner,
        toilet: null,
        want: null,
        here: null,
        hereFor: null,
        path: null,
        sheet: "corner",
      });
    },
    chooseToilet(toilet) {
      pinned = true;
      update({ toilet, want: null, sheet: "toilet" });
    },
    openSheet: (sheet) => update({ sheet, want: null }),
    closeSheet() {
      const s = state;
      if (s.sheet === "corner") {
        pinned = false;
        update({
          sheet: null,
          corner: null,
          toilet: null,
          want: null,
          here: null,
          hereFor: null,
          path: null,
        });
      } else if (s.sheet === "toilet") {
        if (s.corner) update({ sheet: "corner", want: null });
        else update({ sheet: null, toilet: null, want: null, path: null });
      } else if (ownSheets.includes(s.sheet)) {
        update({ sheet: s.corner ? "corner" : s.toilet !== null ? "toilet" : null });
      }
    },
  };
  if (state.page === "map") void ensureCity();
  return store;
}

/** The answers that belong to the city that was left. */
const gone = (): Partial<State> => ({
  dropped: [],
  status: "loading",
  error: null,
  problem: null,
  streets: null,
  coarse: null,
  list: null,
  savedOn: null,
  network: null,
  reach: null,
  day: null,
  here: null,
  hereFor: null,
  path: null,
});
