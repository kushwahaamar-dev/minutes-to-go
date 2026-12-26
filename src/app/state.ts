import type { Coarse } from "../city/index.ts";
import type { Problem } from "../load/fetch.ts";
import type {
  CityList,
  Day,
  Here,
  Lang,
  Moment,
  Need,
  Network,
  Path,
  Reach,
  Streets,
} from "../core/types.ts";
import type { Sun } from "../light/index.ts";

export type Page = "map" | "after-dark" | "how";

/** The panel that is open over the map. Corner and toilet follow what was chosen on the map. */
export type Sheet = "corner" | "toilet" | "find" | "city" | "menu" | "filters" | "share";

/** A city the site has. */
export interface CityInfo {
  id: string;
  /** The address of its page: "new-york". */
  slug: string;
  /** In the city's own language. */
  name: string;
  streets: string;
  list: string;
  lat: number;
  lon: number;
  /** West, south, east and north in degrees: where the city lies, for saying which city a position is in. */
  bbox?: [number, number, number, number];
  /** A first picture worth opening on: a long list and a good share of the streets lit by day. */
  first?: boolean;
}

export const MINUTES = [2, 3, 5, 10, 15] as const;
export const DEFAULT_MINUTES = 10;
/** Days after today that can be chosen. */
export const DAYS_AHEAD = 13;
export const PACE = { normal: 1.2, slow: 0.8 } as const;

export interface Corner {
  x: number;
  y: number;
  /** Where the visitor's own position put them. Never written to the address. */
  located?: boolean;
  /** Set when the walk begins on another street than the one the finger was on: how far, and why. Never written to the address. */
  moved?: { metres: number; because: Here["because"] };
}

/** Everything the page shows is in here. Only the store changes it. */
export interface State {
  // what the visitor chose
  page: Page;
  city: string;
  minutes: number;
  pace: number;
  /** The date being looked at, in the city, "YYYY-MM-DD". */
  date: string;
  /** Minutes after midnight in the city. */
  minute: number;
  /** True while date and minute are the present moment in the city. */
  follow: boolean;
  stepFree: boolean;
  free: boolean;
  baby: boolean;
  /** Filters an address or this device asked for that the city's list cannot answer: they were left out, and the page says so once. */
  dropped: ("stepFree" | "free" | "baby")[];
  corner: Corner | null;
  /** The name an address gave that is no page of ours, until the visitor chooses something: the page says once that it opened another city. */
  lost: string | null;
  /** An index into `network.toilets`. */
  toilet: number | null;
  /** The id of the toilet an address asked for, until the city has loaded and it is found. */
  want: string | null;
  sheet: Sheet | null;
  lang: Lang;

  // worked out from the choices
  /** The city's date now. The two weeks that can be chosen start here. */
  today: string;
  /** 0 in day, 1 in night: the sun at this city, date and minute. */
  dark: number;
  sun: Sun;

  // what the engine answered
  status: "loading" | "ready" | "failed";
  /** A message when something other than a city load failed, or the city did not load. */
  error: string | null;
  /** What went wrong with the city's files, when they did not load. */
  problem: Problem | null;
  streets: Streets | null;
  /** The rough city, from the first part of the street file, until the whole city is there. */
  coarse: Coarse | null;
  list: CityList | null;
  /** When the list is a copy saved on this device because the network did not answer. */
  savedOn: Date | null;
  network: Network | null;
  reach: Reach | null;
  day: Day | null;
  here: Here | null;
  /** The moment and need `here` was worked out for, which may be older than the clock. */
  hereFor: { moment: Moment; need: Need } | null;
  path: Path | null;
}

export const needOf = (
  s: Pick<State, "minutes" | "pace" | "stepFree" | "free" | "baby">,
): Need => ({
  minutes: s.minutes,
  pace: s.pace,
  stepFree: s.stepFree,
  free: s.free,
  baby: s.baby,
});
