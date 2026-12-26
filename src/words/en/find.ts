import type { Refused } from "../../find/locate.ts";

export const find = {
  title: "Find a place",
  label: "Station, square, park or street",
  locate: "Use my position",
  stays:
    "Your position is asked for only when you press this button. It stays in this page and is not sent anywhere.",
  looking: "Looking for your position.",
  loading: "The city is still loading.",
  /** The position is in another city that the page has. The button opens it, keeping the hour and the settings. */
  youAreIn: (city: string) => `You are in ${city}.`,
  openCity: (city: string) => `Open ${city}`,
  /** The position is in none of the cities. */
  outsideAll: (city: string, distance: string) =>
    `Your position is outside every city here. The nearest is ${city}, ${distance} away.`,
  none: (city: string) => `No place of that name in ${city}.`,
  found: (n: number) => `${n} ${n === 1 ? "place" : "places"} found.`,
  refused: {
    outside: (city: string) =>
      `Your position is outside ${city}, so there is no corner to show. Search for a place instead.`,
    denied:
      "The browser did not give us your position. Search for a place instead, or allow it for this page and press the button again.",
    unavailable: "Your position could not be found just now. Search for a place instead.",
    slow: "Finding your position took too long. Press the button to try again, or search for a place.",
    rough:
      "Your position is known only to within a kilometre or more, which is too rough to name a corner. Search for a place instead.",
    wrong:
      "The position your device gave does not make sense. Search for a place instead.",
  } satisfies Record<Refused, string | ((city: string) => string)>,
  kinds: {
    station: "station",
    square: "square",
    park: "park",
    sight: "sight",
    street: "street",
    quarter: "quarter",
  },
};
