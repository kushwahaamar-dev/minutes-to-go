import type { Format } from "../format.ts";

export const dark = {
  title: "After dark",
  intro: (cities: string, day: string) =>
    `${cities} cities at the same local hour, on one clock. Every figure is for ${day}, from each city's own list.`,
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
    `${f.count(open)} of ${f.number(listed)}`,
  ofListed: (listed: string) => `of ${listed} listed as open`,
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
    title: "Why the cities are not ranked",
    text: "The lists are not alike. Some name only the toilets the city runs, others add stations, parks and libraries, and the share of entries with hours we can read differs from city to city; the table gives it. A short list can make a city look dark, and a list that says 24 hours for everything can make it look lit. The cities stand in alphabetical order for that reason.",
  },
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
    hongkong:
      "Nearly every entry on its list says 24 hours, so the picture hardly changes. We checked none against a second source.",
  } as Record<string, string>,
  picture: "A picture of this hour",
};
