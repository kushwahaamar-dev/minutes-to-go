import type { State } from "../../core/types.ts";

export const corner = {
  title: "This corner",
  here: (minutes: number, spans: string) =>
    `Here, a toilet is listed as open within ${minutes} minutes ${spans}.`,
  hereNever: (minutes: number) =>
    `Here, nothing is listed as open within ${minutes} minutes at any time on this day.`,
  hereAllDay: "all day",
  span: (from: string, to: string) => `from ${from} to ${to}`,
  none: (minutes: number, time: string) =>
    `Nothing is listed as open within ${minutes} minutes of here at ${time}.`,
  nearest: (walk: number, name: string) =>
    `The nearest is ${walk} minutes away: ${name}.`,
  nothingNear: (time: string) => `Nothing is listed as open near here at ${time}.`,
  list: "Nearest toilets",
  walk: (minutes: number, distance: string) => `${minutes} min, ${distance}`,
  state: {
    open: (until: string | null) =>
      until ? `Listed as open until ${until}` : "Listed as open",
    unsure: "Hours not known",
    shut: "Listed as shut",
    out: "Listed as out of order",
  } satisfies Record<State, string | ((until: string | null) => string)>,
  nextDay: "tomorrow",
};

export const toilet = {
  openUntil: (until: string) => `Listed as open until ${until}.`,
  openAlways: "Listed as open around the clock.",
  shutUntil: (at: string) => `Listed as shut. The list gives it as open from ${at}.`,
  shut: "Listed as shut.",
  out: "Listed as out of order.",
  unsure: "The list gives no hours we can read for this moment.",
  onlyMapped: "Only on OpenStreetMap, not on the city's list.",
  hoursToday: "Hours on this day",
  hoursNone: "None listed",
  hoursWords: "The list's own words",
  price: "Price",
  stepFree: "Step-free",
  baby: "Changing table",
  who: "Who may use it",
  yes: "Yes",
  no: "No",
  unknown: "The list does not say",
  free: "Free",
  access: { public: "Anyone", ask: "Ask a member of staff", customers: "Customers only" },
  from: (title: string, owner: string, fetched: string) =>
    `From the list "${title}", kept by ${owner}, taken on ${fetched}.`,
  touched: (date: string) => `This entry was last changed on ${date}.`,
  checked: (verdict: string, words: string, source: string, date: string) =>
    `Checked on ${date}, ${source}: ${verdict}. ${words}`,
  verdicts: {
    confirmed: "confirmed",
    contradicted: "contradicted",
    "nothing found": "nothing found",
  },
  listPage: "The list's page",
  report: "Tell the city something is wrong",
  unjoined: "We could not connect this one to a street you can walk.",
  urinal: "Urinal only. It is not counted.",
};
