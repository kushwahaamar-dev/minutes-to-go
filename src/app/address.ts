import { WORLD, type Lang } from "../core/types.ts";
import { splitLanguage, withLanguage } from "../words/choose.ts";
import { LANGUAGES } from "../words/languages.ts";
import { addDays, dayNumber } from "../hours/index.ts";
import {
  DAYS_AHEAD,
  DEFAULT_MINUTES,
  MINUTES,
  PACE,
  type CityInfo,
  type Corner,
  type Page,
  type State,
} from "./state.ts";

/** What an address says. Anything it does not say is left out. */
export interface Address {
  page: Page;
  /** The language in front of the path ("/de/berlin"), when the address has one. */
  lang?: Lang;
  /** Null on "/" and on a path that is no city: the caller picks one. */
  city: string | null;
  minutes?: number;
  pace?: number;
  date?: string;
  minute?: number;
  stepFree?: boolean;
  free?: boolean;
  baby?: boolean;
  corner?: Corner;
  /** The id of a toilet whose card is open. It is looked up when the city has loaded. */
  toilet?: string;
  /** What the path called that is no page of ours, as letters only ("hongkong"): the page opens on another city and says so once. */
  unknown?: string;
}

/** Longer than anything we write, so it is somebody else's. */
const LONGEST = 600;

/** What the ids in the lists and in the street files are made of. */
const TOILET_ID = /^[A-Za-z0-9._:/-]{1,120}$/;

const PAGES: Record<string, Page> = { "after-dark": "after-dark", how: "how" };

function pageOf(
  path: string,
  cities: CityInfo[],
): Pick<Address, "page" | "city" | "unknown"> {
  const name = path.slice(0, LONGEST).replace(/^\/+|\/+$/g, "");
  let decoded = "";
  try {
    decoded = decodeURIComponent(name).toLowerCase();
  } catch {
    // a broken escape is a path that is nothing
  }
  const page = PAGES[decoded];
  if (page) return { page, city: null };
  const city = cities.find((c) => c.slug === decoded)?.id ?? null;
  const letters = decoded.replace(/[^\p{L}\p{N}]/gu, "");
  return {
    page: "map",
    city,
    ...(!city && letters && { unknown: letters.slice(0, 40) }),
  };
}

const validDate = (text: string): boolean =>
  /^\d{4}-\d\d-\d\d$/.test(text) && addDays(text, 0) === text;

/**
 * Reads an address. Junk, very long input, cities that do not exist and dates outside
 * the two weeks are left out, never an error. `today` is the city's date now.
 */
export function readAddress(
  path: string,
  hash: string,
  cities: CityInfo[],
  today: (city: string) => string,
  offered: readonly Lang[] = LANGUAGES,
): Address {
  const { lang, path: rest } = splitLanguage(path, offered);
  const address: Address = { ...pageOf(rest, cities), ...(lang && { lang }) };
  if (address.page !== "map" || !address.city || hash.length > LONGEST) return address;
  const params = new URLSearchParams(hash.replace(/^#/, ""));

  const minutes = params.get("m") ?? "";
  if (/^\d{1,2}$/.test(minutes) && (MINUTES as readonly number[]).includes(+minutes))
    address.minutes = +minutes;
  if (params.get("slow") === "1") address.pace = PACE.slow;
  for (const [key, name] of [
    ["stepfree", "stepFree"],
    ["free", "free"],
    ["baby", "baby"],
  ] as const)
    if (params.get(key) === "1") address[name] = true;

  const date = params.get("d");
  const first = today(address.city);
  if (date && validDate(date)) {
    const ahead = dayNumber(date) - dayNumber(first);
    if (ahead >= 0 && ahead <= DAYS_AHEAD) address.date = date;
  }
  const time = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(params.get("t") ?? "");
  if (time) address.minute = Number(time[1]) * 60 + Number(time[2]);

  const at = /^(\d{1,10}),(\d{1,10})$/.exec(params.get("at") ?? "");
  if (at) {
    const [x, y] = [Number(at[1]), Number(at[2])];
    if (x < WORLD && y < WORLD) address.corner = { x, y };
  }
  const toilet = params.get("toilet") ?? "";
  if (TOILET_ID.test(toilet)) address.toilet = toilet;
  return address;
}

const hhmm = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

/** The address that says what the state says, and nothing that is the default. */
export function writeAddress(
  s: Pick<
    State,
    | "page"
    | "city"
    | "minutes"
    | "pace"
    | "date"
    | "minute"
    | "follow"
    | "stepFree"
    | "free"
    | "baby"
    | "corner"
  > &
    Partial<Pick<State, "toilet" | "want" | "sheet" | "network">> & { lang?: Lang },
  cities: CityInfo[],
): { path: string; hash: string } {
  const at = (path: string) => withLanguage(s.lang ?? "en", path);
  if (s.page !== "map") return { path: at(`/${s.page}`), hash: "" };
  const city = cities.find((c) => c.id === s.city);
  const params = new URLSearchParams();
  if (s.minutes !== DEFAULT_MINUTES) params.set("m", String(s.minutes));
  if (s.pace === PACE.slow) params.set("slow", "1");
  if (s.stepFree) params.set("stepfree", "1");
  if (s.free) params.set("free", "1");
  if (s.baby) params.set("baby", "1");
  if (!s.follow) {
    params.set("d", s.date);
    params.set("t", hhmm(s.minute));
  }
  if (s.corner && !s.corner.located)
    params.set("at", `${Math.round(s.corner.x)},${Math.round(s.corner.y)}`);
  const toilet =
    s.sheet === "toilet" && s.toilet != null && s.network
      ? s.network.toilets[s.toilet]?.id
      : s.want;
  if (toilet) params.set("toilet", toilet);
  const text = params
    .toString()
    .replace(/%2C/g, ",")
    .replace(/%3A/g, ":")
    .replace(/%2F/g, "/");
  return { path: at(`/${city?.slug ?? ""}`), hash: text ? `#${text}` : "" };
}
