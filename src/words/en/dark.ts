import type { Format } from "../format.ts";

export const dark = {
  title: "After dark",
  intro:
    "Every city on its own list, at the same hour on the same clock. Each window is one toilet. A lit window is listed as open.",
  play: "Play from 14:00",
  clock: "Hour",
  of: (f: Format, open: number, listed: number) =>
    `${f.count(open)} of ${f.number(listed)}`,
  streets: (percent: number) =>
    `${percent}% of its streets are within ten minutes' walk of one, on an ordinary Wednesday.`,
  nothing: "Nothing is listed as open",
  table: "The same figures as a table",
  columns: {
    city: "City",
    listed: "On the list",
    open: "Listed as open",
    streets: "Streets within 10 minutes",
  },
  file: "The numbers as a file",
  night: (name: string, open: number, time: string, f: Format) =>
    `${name}'s list has ${f.number(open)} ${f.plural(open, { one: "toilet", other: "toilets" })} listed as open at ${time}.`,
  loading: "Loading the lists.",
};
