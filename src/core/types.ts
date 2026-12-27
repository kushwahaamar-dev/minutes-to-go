/**
 * The contract between the parts of Minutes to Go.
 *
 *   data/lists    city lists           -> lists/<city>.json      CityList
 *   data/streets  OpenStreetMap        -> public/streets/<city>  Streets (binary, see src/city)
 *   src/engine    both, in a worker    -> Network, Reach, Day, Here
 *   src/map       Network and Reach    -> the picture
 */

export type Lang = "en" | "fr" | "de" | "es" | "it";

// ---- hours ----

/**
 * Minutes after midnight. `to` is always after `from`; past 1440 it runs into the next day.
 * An end may also be SUNRISE or SUNSET: the list says "dawn to dusk" or "daylight hours". The
 * moment is worked out for each date from the city's position (src/hours/sun.ts), and the
 * reading is cautious: the toilet is open only from half an hour after an edge that begins
 * the hours until half an hour before one that ends them, and unsure in the hour around each.
 */
export type Interval = [from: number, to: number];

/** Interval ends that mean the sun. Negative so that no minute of the day can be mistaken for them. */
export const SUNRISE = -1;
export const SUNSET = -2;

/** Monday to Sunday. An empty day is a day it stays shut, or a day nothing is known about when the season's `outside` is "unsure". */
export type Week = [
  Interval[],
  Interval[],
  Interval[],
  Interval[],
  Interval[],
  Interval[],
  Interval[],
];

export interface Season {
  /** "MM-DD", both days included, may run over New Year. Left out: the whole year. */
  from?: string;
  to?: string;
  week: Week;
  /**
   * What the source lets us say about the time outside these hours.
   * "unsure" is for lists that promise more without saying when ("open later seasonally").
   */
  outside: "shut" | "unsure";
}

export interface Hours {
  /** The source's own words, for the card. */
  raw: string | null;
  /** read: the seasons below say it all. unread: there are words we cannot read. none: no words. */
  read: "read" | "unread" | "none";
  /** Days of the year in no season are days it stays shut. */
  seasons: Season[];
  /** What the source says about public holidays. "same": hours apply on holidays too; "shut": closed; null: nothing, or hours that differ from the weekday. */
  holidays: "same" | "shut" | null;
}

// ---- toilets ----

export type ToiletKind =
  | "street"
  | "park"
  | "library"
  | "station"
  | "market"
  | "cemetery"
  | "building"
  | "petrol"
  | "snackbar"
  | "cafe"
  | "bus"
  | "plaza"
  | "sports"
  | "other";

export interface Toilet {
  /** Stable from one day to the next, taken from the source where it has one. */
  id: string;
  /** list: the city's own list. osm: only on OpenStreetMap, and never lit on its word alone. */
  from: "list" | "osm";
  name: string;
  /** The list's own words for the name, kept when `name` was written out for a reader. */
  listName?: string;
  /** Street address or a short description of where it is. */
  where: string | null;
  /**
   * A second street the toilet is joined to, besides the nearest one: its address names it, it runs almost as near,
   * and the two meet only a long way round. Worked out by data/lists/street.ts.
   */
  alsoOn?: string;
  lon: number;
  lat: number;
  kind: ToiletKind;
  /** The list's own word for this sort of toilet where the list has one and a visitor may not know it: "sanisette", "WC". */
  term?: string;
  /** false when the source itself says it is closed or out of order. */
  working: boolean;
  /** Why it is not working, in the source's words. */
  note: string | null;
  hours: Hours;
  /** ask: a partner café or a front desk. customers: only if you buy something. */
  access: "public" | "ask" | "customers";
  /** True where the list itself says who may use it. Left out, the list says nothing and `access` is only our reading. */
  accessSaid?: boolean;
  urinalOnly: boolean;
  free: boolean | null;
  price: string | null;
  stepFree: boolean | null;
  baby: boolean | null;
  /** When the source last edited this entry, "YYYY-MM-DD". */
  touched: string | null;
  /** The source's own page about it. */
  link: string | null;
  /** What a second source said when someone looked, from lists/checked. */
  check?: Check;
}

/**
 * A second source's word about one entry. "contradicted" means the list is wrong about it,
 * so it is never lit as open. The other two change nothing.
 */
export interface Check {
  verdict: "confirmed" | "contradicted" | "nothing found";
  source: string;
  /** "YYYY-MM-DD" */
  date: string;
  words: string;
}

export interface ListInfo {
  /** The name the owner gives the list. */
  title: string;
  owner: string;
  url: string;
  licence: string;
  licenceUrl: string;
  /** The credit line the licence asks for. */
  credit: string;
  /** When we took it, and when the owner last changed it. */
  fetched: string;
  changed: string | null;
  /** Where to tell the owner that an entry is wrong. */
  report: string | null;
}

export interface CityList {
  city: string;
  list: ListInfo;
  toilets: Toilet[];
}

/** A moment on the city's own clock. */
export interface Moment {
  /** "YYYY-MM-DD" */
  date: string;
  /** Minutes after midnight, 0 to 1439. */
  minute: number;
}

/**
 * open: the city's list says so for this moment, and it is a toilet anyone may use.
 * unsure: there is a toilet, and nobody we trust says whether it is open.
 * shut: listed hours say it is closed now.
 * out: listed as closed or out of order.
 */
export type State = "open" | "unsure" | "shut" | "out";

// ---- streets ----

/** Positions are whole numbers: 2^30 is the width of the web mercator world, so 1 is about 4 cm. */
export const WORLD = 2 ** 30;

/** `Lines.kind` holds an index into this list. */
export const LINE_KINDS = [
  "street",
  "main",
  "path",
  "steps",
  "square",
  "bridge",
] as const;
export type LineKind = (typeof LINE_KINDS)[number];

export interface Lines {
  /** The joints at both ends. */
  a: Uint32Array;
  b: Uint32Array;
  /** Walking length. */
  metres: Float32Array;
  kind: Uint8Array;
  /** Into `names`. 0 is no name. */
  name: Uint16Array;
  /** Line i is drawn through points first[i] .. first[i + 1] - 1, both joints included. */
  first: Uint32Array;
  x: Int32Array;
  y: Int32Array;
}

/** Open lines: line i runs through points first[i] .. first[i + 1] - 1. */
export interface Polylines {
  first: Uint32Array;
  x: Int32Array;
  y: Int32Array;
}

export interface Ground {
  kind: "land" | "water" | "green";
  /** Rings of x, y pairs. The first is the outside, the others are holes. */
  rings: Int32Array[];
}

export interface Label {
  text: string;
  x: number;
  y: number;
  kind: "district" | "quarter" | "park" | "water" | "station";
  /** 0 is the most important. */
  rank: number;
}

/** Something a person may type: a station, a square, a park, a museum, a street. */
export interface Spot {
  text: string;
  /** "Paris 11e", "Brooklyn": tells two of the same name apart. */
  area: string | null;
  kind: "station" | "square" | "park" | "sight" | "street" | "quarter";
  x: number;
  y: number;
}

/** What is known about a city before any list is read. Changes rarely. */
export interface Streets {
  city: string;
  /** The date of the OpenStreetMap extract. */
  made: string;
  joints: { x: Int32Array; y: Int32Array };
  lines: Lines;
  names: string[];
  ground: Ground[];
  /** Roads at ground level that nobody may walk along (motorways and the like). Nothing is joined across one. */
  barriers: Polylines;
  labels: Label[];
  spots: Spot[];
  /** Toilets on OpenStreetMap inside the city. */
  mapped: Toilet[];
}

// ---- what the engine makes of both ----

/** Streets with a joint wherever a toilet meets a street. This is what gets drawn. */
export interface Network {
  joints: { x: Int32Array; y: Int32Array };
  lines: Lines;
  /** The city's list first, then OpenStreetMap toilets that are not on it. */
  toilets: Toilet[];
  /** Per toilet: its joint, or -1 when no street is near enough, and the metres from door to street. */
  joint: Int32Array;
  spur: Float32Array;
}

export interface Need {
  minutes: number;
  /** 1.2 for most people, 0.8 for a slow walk. */
  pace: number;
  stepFree: boolean;
  free: boolean;
  baby: boolean;
}

/** No toilet within the largest distance the engine looks at. */
export const FAR = 65535;

export interface Reach {
  moment: Moment;
  /**
   * Per joint: decimetres to the nearest open toilet, and to the nearest unsure one. FAR when none.
   * A toilet that shuts before the longest walk is over counts from as much farther away as the
   * walk is cut short, so the limit less this number is always what the streets beyond can use.
   */
  open: Uint16Array;
  unsure: Uint16Array;
  /** Per toilet, in the order of Network.toilets. */
  states: State[];
  count: { open: number; unsure: number; shut: number; out: number };
  /** Street length within the minutes asked for: of an open one, of an unsure one only, and in all. */
  metres: { open: number; unsure: number; all: number };
}

/** The city's day in quarter hours: what the clock is drawn from. */
export interface Day {
  date: string;
  /** 96 values each. */
  open: Uint16Array;
  unsure: Uint16Array;
  /** The name of the public holiday, if it is one. */
  holiday: string | null;
}

export interface Near {
  toilet: number;
  metres: number;
  state: State;
  /** Minutes after midnight when it shuts or opens next; null when it never does or nobody says. */
  until: number | null;
  /** Listed as open now, and no longer by the time somebody who sets out now is there. */
  late: boolean;
  /** Hours are known and listed as open, but the list says nothing about this filter, which was asked for. */
  silent?: "stepFree" | "free" | "baby";
}

/** A filter that can leave nothing to reach, and the nearest one listed as open that there is without it. */
export interface Without {
  filter: "stepFree" | "free" | "baby";
  toilet: number;
  metres: number;
}

/** One corner of the city and its own day. */
export interface Here {
  /** The street joint the walk begins at: the nearest one from which one can get anywhere. -1 when the city has no streets. */
  joint: number;
  /** How far the place asked about is from that joint, in metres. */
  off: number;
  /** Why the walk does not begin at the nearest street, when it does not: steps cut it off the step-free streets, or it is a bit of street that leads nowhere. */
  because: "steps" | "island" | null;
  /**
   * At most five rows, nearest first: the open ones that can be reached in time (none farther than
   * 45 minutes unless it is the only one), and at most two nearer ones that are late or unsure.
   */
  near: Near[];
  /** Set when something listed as open is within the minutes and still open on arrival: the last minute somebody can set out and make it (past 1440 is the next day), null when it never shuts. */
  within: { last: number | null } | null;
  /** Set when no open toilet is near under the filters and one is without one of them. */
  without: Without | null;
  /** Per quarter hour, for somebody who sets out then: 2 an open toilet within the minutes and still open on arrival, 1 only an unsure one, 0 none. */
  day: Uint8Array;
}

/** One stretch of the way along one street, path or flight of steps. */
export interface Leg {
  /** The street's name, or null when it has none. */
  name: string | null;
  kind: LineKind;
  metres: number;
  /** Degrees clockwise from north that the stretch sets out in. */
  heading: number;
  /** Degrees to the right of the way the stretch before arrived (negative: to the left). 0 for the first. */
  turn: number;
  /** Where it begins, on the drawn way, in the units of its points. */
  x: number;
  y: number;
}

/** Where the door is, seen from the end of the last street. */
export interface Door {
  /** Metres from the street to the door. */
  metres: number;
  side: "left" | "right" | "ahead" | "here";
}

export interface Path {
  /** x, y pairs from the corner to the door. */
  points: Int32Array;
  metres: number;
  steps: boolean;
  /** The same way as streets, in order, for the words. */
  legs: Leg[];
  door: Door;
}

export interface Engine {
  load(streets: Streets, list: CityList): Promise<Network>;
  reach(moment: Moment, need: Need): Promise<Reach>;
  day(date: string, need: Need): Promise<Day>;
  here(x: number, y: number, moment: Moment, need: Need): Promise<Here>;
  path(x: number, y: number, toilet: number, need: Need): Promise<Path | null>;
}

/** The engine as the page uses it. */
export interface CityEngine extends Engine {
  /**
   * Reads a city file and loads it, both in the engine's own thread, so that the page's thread does
   * not spend the first seconds decoding. Gives the page the streets as well as the network.
   */
  open(
    bytes: Uint8Array,
    list: CityList,
  ): Promise<{ streets: Streets; network: Network }>;
}
