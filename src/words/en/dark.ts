import type { Format } from "../format.ts";

export const dark = {
  title: "After dark",
  /** Says the order too: the first city is the one with the most windows that change. */
  intro: (cities: string) =>
    `${cities} cities at the same local hour, on one clock. The one with the most windows that change between 14:00 and 23:00 comes first.`,
  /** The day every figure is for, said once before the key. */
  when: (day: string) => `${day}.`,
  /** The one line that says what a window is, in three parts. */
  key: {
    lead: "One window for each toilet on the list.",
    open: "listed as open",
    unsure: "hours not known",
    shut: "listed as shut",
  },
  /** "Wednesday 23 December" */
  longDay: (date: string) =>
    new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }),
  play: "Play from 14:00",
  stop: "Stop",
  clock: "Hour, the same in every city",
  of: (f: Format, open: number, listed: number) =>
    `${open === 0 ? "none" : f.count(open)} of ${f.number(listed)}`,
  /** When none are listed as open the figure is a word that reads with "of 15". */
  none: "None",
  ofListed: (listed: string) => `of ${listed} are listed as open`,
  streets: (percent: number, time: string) =>
    `${percent}% of its streets are within ten minutes' walk of one at ${time}.`,
  loading: "Loading the lists.",
  failed: "The lists could not be loaded.",
  table: {
    title: "The same figures as a table",
    caption: (day: string, time: string) =>
      `${day}, ${time}. Streets are counted at the whole hour.`,
    city: "City",
    listed: "On the list",
    known: "Hours we can read",
    open: "Listed as open",
    streets: "Streets within 10 minutes",
    change: "Windows that change, 14:00 to 23:00",
    changed: (changed: string, readable: string, percent: number) =>
      `${changed} of ${readable}, ${percent}%`,
  },
  files: {
    title: "The figures as files",
    text: "Every city, every hour of the day, as it was counted for this page.",
    csv: "CSV",
    json: "JSON",
    full: "The whole numbers file",
  },
  how: {
    title: "How these were counted",
    counted: (day: string) =>
      `We count a toilet when the city's own list says it is working, anyone may use it, it is not only a urinal, and its listed hours for ${day} include the minute. Entries with no hours, hours we cannot read, and customers-only toilets are left out of that count. The share of streets is of walkable street length from OpenStreetMap, at 1.2 metres a second, within ten minutes of a toilet counted that way. Nothing is added for lights, stairs or queues.`,
    sentences:
      "The sentence under a city says only what we checked against a second source. Where we did not check, there is no sentence.",
  },
  ranking: {
    title: "How the cities are ordered",
    text: "A window changes when the list gives a toilet as open at one of the two hours and not at the other. Only entries whose hours we can read are counted, and the city with the most changed windows stands first. A long list changes more windows than a short one, so the table gives the share as well. The lists are not alike: some name only the toilets the city runs, others add stations, parks and libraries. A short list can make a city look dark, and a list that says 24 hours for everything can make it look lit.",
  },
  /** Under the picture to save, when the page has more cities than the picture can hold. */
  pictureRule: (shown: string, all: string) =>
    `The picture shows ${shown} of the ${all} cities, the ones that look most unlike each other. It starts with the city whose windows change most. Each next one is the city whose shares of windows listed as open at 14:00 and at 23:00 are farthest from every city already chosen.`,
  /** What a city's list says about its nights, where we checked enough to say. */
  nights: {
    newyork:
      "Most of the list is Parks restrooms listed 8 am to 4 pm. Of the 26 entries whose hours include 11 pm on a December Wednesday, a second source confirmed 12 and contradicted 8.",
    paris:
      "The list has 156 sanisettes listed as open around the clock. The tourist office gives about 150 of roughly 400 as open around the clock. We could not check any one of them.",
    berlin:
      "No page other than the city's own gives hours for a single toilet. Its file says some 24-hour toilets close in hard frost.",
    vienna:
      "Of 25 entries we checked, 2 were contradicted. The Donauinsel toilet is marked closed for winter in the city's own record, and Stephansplatz has attendants only until 23:00.",
    munich:
      "A council report of October 2025 gives the toilets in the central U-Bahn stations as open 6:00 to 24:00, and says the operator refused 24-hour opening. Of 25 entries we checked, 2 had a second source.",
    lyon: "Of 25 entries we checked, 1 had a second source and 1 was contradicted: the tourist office gives Place Guichard 6:00 to 22:00 where the list says 6:00 to 2:00.",
  } as Record<string, string>,
  /** The one place the page speaks of a city it does not draw. */
  off: "Hong Kong is not drawn here because of the terms of its open data; its hygiene department told the Legislative Council in December 2023 that all its public toilets are open 24 hours a day (paper CB(2)1125/2023(03)).",
  picture: "A picture of this hour",
};
