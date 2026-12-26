import type { State, ToiletKind } from "../../core/types.ts";
import type { Format } from "../format.ts";

/** The end of a stretch of hours: the end of the day is midnight, not "12 am". */
const endText = (f: Format, end: number) => (end === 1440 ? "midnight" : f.time(end));

const untilText = (f: Format, until: number) =>
  until > 1440 ? `tomorrow ${f.time(until)}` : endText(f, until);

/** How far a toilet is, in the corner's list and on the toilet's own card. */
const walk = (minutes: number, distance: string) => `${minutes} min, ${distance}`;

export const corner = {
  title: "This corner",
  /** "Rue Rambuteau at Boulevard de Sébastopol", or one street. */
  at: (first: string, second: string | null) =>
    second ? `${first} at ${second}` : first,
  /** The sentence the sheet leads with: until when, or where the nearest is. */
  open: (f: Format, minutes: number, until: number | null) =>
    until === null
      ? `A toilet is listed as open within ${minutes} minutes of here, around the clock.`
      : `A toilet is listed as open within ${minutes} minutes of here until ${untilText(f, until)}.`,
  none: (minutes: number, time: string) =>
    `Nothing is listed as open within ${minutes} minutes of here at ${time}.`,
  late: (minutes: number) =>
    `Nothing within ${minutes} minutes of here is still listed as open by the time you get there.`,
  leaveBy: (time: string) => `Set out by ${time} to be there in time.`,
  nearest: (walk: number, name: string) =>
    `The nearest one listed as open is ${walk} ${walk === 1 ? "minute" : "minutes"} away: ${name}.`,
  nothingNear: "No toilet listed as open can be reached on foot from here in time.",
  noStreet: "There is no street we know of near this place.",
  working: "Working out this corner.",
  day: (minutes: number, spans: string) =>
    `On this day, a toilet is listed as open within ${minutes} minutes of here ${spans}.`,
  dayNever: (minutes: number) =>
    `On this day, nothing is listed as open within ${minutes} minutes of here.`,
  dayAll: "all day",
  span: (f: Format, from: number, to: number) =>
    from === 0 && to === 1440
      ? "around the clock"
      : `from ${f.time(from)} to ${endText(f, to)}`,
  list: "Nearest toilets",
  walk,
  way: "The way is drawn on the map.",
  wayWithSteps: "The way is drawn on the map. It has steps.",
  state: {
    open: (until: string | null) =>
      until ? `Listed as open until ${until}` : "Listed as open around the clock",
    unsure: "Hours not known",
    shut: "Listed as shut",
    out: "Listed as out of order",
  } satisfies Record<State, string | ((until: string | null) => string)>,
  /** In the list, for one that shuts while you are on the way. */
  openLate: (until: string) => `Listed as open until ${until}, before you could be there`,
  untilText,
  nextDay: "tomorrow",
  onlyMapped: "Only on OpenStreetMap",
};

export const toilet = {
  kinds: {
    street: "Street toilet",
    park: "Park",
    library: "Library",
    station: "Station",
    market: "Market",
    cemetery: "Cemetery",
    building: "Building",
    petrol: "Petrol station",
    snackbar: "Snack bar or kiosk",
    cafe: "Café or restaurant",
    bus: "Bus station or terminal",
    plaza: "Private plaza",
    sports: "Sports venue",
    other: "Toilet",
  } satisfies Record<ToiletKind, string>,
  /** The kind of place, then the list's own word for it where it has one: "Street toilet (sanisette)". */
  kindWith: (kind: string, term: string) => `${kind} (${term})`,
  /** One line under the kind for the kinds a visitor may not know. */
  kindNote: {
    plaza: "A public space in a private building.",
  } as Partial<Record<ToiletKind, string>>,
  openUntil: (until: string) => `Listed as open until ${until}.`,
  openLate: (until: string) =>
    `Listed as open until ${until}, before you could be there from the corner.`,
  openAlways: "Listed as open around the clock.",
  shutUntil: (at: string) => `Listed as shut. It is listed as open from ${at}.`,
  shut: "Listed as shut.",
  out: "Listed as out of order.",
  unsure: "The list gives no hours we can read for this moment.",
  onlyMapped:
    "Only on OpenStreetMap, not on the city's list. Nobody has said when it is listed as open.",
  facts: {
    walk: "Walk from the corner",
    price: "Price",
    stepFree: "Step-free",
    baby: "Changing table",
    who: "Who may use it",
  },
  yes: "Yes",
  no: "No",
  unknown: "The list does not say",
  /** Step-free is what the city's list says about the toilet, not something we checked. */
  listSays: { yes: "Yes, says the list", no: "No, says the list" },
  noList:
    "No list says whether a toilet needs a key or is out of order today, and neither do we.",
  free: "Free",
  notFree: "Not free",
  walk,
  access: { public: "Anyone", ask: "Ask a member of staff", customers: "Customers only" },
  accessUnsaid: "The list does not say who may use it.",
  takeMe: {
    label: "Take me there",
    says: {
      apple:
        "Opens Apple Maps with walking directions to this toilet. Nothing is sent before you press it.",
      phone:
        "Opens your phone's own maps app at this toilet. Nothing is sent before you press it.",
      osm: "Opens OpenStreetMap at this toilet. Nothing is sent before you press it.",
    },
  },
  hours: {
    title: "Hours",
    cityWords: "The city writes",
    ourReading: "As we read them",
    none: "The list gives no hours.",
    unread: "We could not read these hours, so they are not used.",
    shut: "Shut",
    unclear: "The list does not say",
    days: (f: Format, from: number, to: number) =>
      from === to ? f.weekday(from) : `${f.weekday(from)} to ${f.weekday(to)}`,
    span: (f: Format, from: number, to: number) =>
      from === 0 && to === 1440
        ? "Around the clock"
        : `${f.time(from)} to ${to > 1440 ? `${f.time(to)} the next day` : endText(f, to)}`,
    season: (f: Format, from: string, to: string) =>
      `${f.monthDay(from)} to ${f.monthDay(to)}`,
    outsideShut: "Outside these hours it is listed as shut.",
    outsideUnsure: "The list mentions later hours in this season without saying when.",
    holidays: {
      same: "These hours stay the same on public holidays.",
      shut: "Shut on public holidays.",
      none: "The list does not say what happens on public holidays. On those days we show every toilet as hours not known, except the ones listed around the clock.",
    },
    noSeason: "On this date the list gives no hours, so it is listed as shut.",
  },
  sourceTitle: "Where this comes from",
  urinal: "Urinal only. It is not counted.",
  unjoined: "We could not connect this one to a street you can walk.",
  from: (f: Format, title: string, owner: string, fetched: string) =>
    `From the list "${title}", kept by ${owner}. We took it on ${f.date(fetched)}.`,
  touched: (f: Format, date: string) => `This entry was last changed on ${f.date(date)}.`,
  second: {
    title: "A second source",
    checked: (f: Format, date: string) => `Looked at on ${f.date(date)}:`,
    /** The note the check file carries, which is written in English: a language gives its own or none. */
    note: (words: string) => words,
    verdicts: {
      confirmed: "confirmed the hours",
      contradicted: "gave other hours, so this toilet is not counted as listed as open",
      "nothing found": "found nothing to confirm or contradict them",
    },
  },
  osm: {
    title: "OpenStreetMap",
    differs: (hours: string) =>
      `OpenStreetMap gives other hours for this place: ${hours}. The light follows the city's list.`,
    same: (hours: string) =>
      `OpenStreetMap gives the same hours for this place: ${hours}. Anyone can edit it, so it does not count as a second source.`,
    unread: (hours: string) =>
      `OpenStreetMap gives these hours for this place: ${hours}. We could not compare them with the list.`,
    link: "See it on OpenStreetMap",
  },
  listPage: "The list's page for this entry",
  report: "Tell the city something is wrong",
  noReport:
    "We found no page that reaches whoever keeps this list. The page of the list itself:",
  back: "Back to the corner",
};
