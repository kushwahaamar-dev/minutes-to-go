import type { Format } from "../format.ts";

export const clock = {
  /** The large figure is followed by this, then the time, then the date. */
  countRest: (f: Format, open: number, listed: number) =>
    `of ${f.number(listed)} ${f.plural(listed, { one: "toilet", other: "toilets" })} ${open === 1 ? "is" : "are"} listed as open at`,
  /** The time after "at" in the sentence of the large figure: German adds "Uhr". */
  atTime: (time: string) => time,
  /** The share stands between "From" and this, in bold. One listed as open that is still listed as open on arrival. */
  shareRest: (minutes: number) =>
    `of the streets you can reach one within ${minutes} minutes.`,
  shareFrom: "From",
  showOpen: (f: Format, open: number) =>
    `Show the ${f.number(open)} listed as open on the map`,
  legend: {
    open: "listed as open",
    unsure: "hours not known",
    rest: "nothing listed as open",
  },
  age: (days: number) => `The list is ${days} days old.`,
  dead: (days: number) => `The list is ${days} days old, so nothing is lit.`,
  slider: "Time of day",
  /** What a screen reader says for the slider's value. */
  sliderValue: (f: Format, time: string, open: number, listed: number) =>
    `${time}, ${f.number(open)} of ${f.number(listed)} ${f.plural(listed, { one: "toilet", other: "toilets" })} listed as open`,
  play: "Play the day",
  stop: "Stop",
  now: "Now",
  nowThere: (city: string, time: string) => `Now in ${city} it is ${time}.`,
  filters: "Filters",
  here: "This corner's day: solid when a toilet is listed as open within reach, broken when only hours not known",
  unit: (f: Format, n: number) =>
    `1 square is ${f.number(n)} ${f.plural(n, { one: "toilet", other: "toilets" })}.`,
  /** The days that can be chosen. */
  day: "Day",
  days: "Choose a day",
  today: "Today",
  tomorrow: "Tomorrow",
  closeDays: "Close",
  /** A square of the calendar, read out: the day, then its holiday if it has one. */
  square: (day: string, holiday: string | null) => (holiday ? `${day}, ${holiday}` : day),
  /** The line under the calendar, one for each holiday in the two weeks. */
  /** The name of a public holiday as the code has it, in English. A language gives the names it has and leaves the rest as they are. */
  holidayName: (name: string) => name,
  holidayOn: (day: string, name: string) => `${day}: ${name}.`,
  holiday: (name: string) => `Public holiday: ${name}.`,
  /** One computed sentence about the day. */
  nothingAtAll: "Nothing is listed as open on this day.",
  flat: (f: Format, low: number, high: number) =>
    low === high
      ? `${f.number(high)} ${high === 1 ? "is" : "are"} listed as open all day.`
      : `Between ${f.number(low)} and ${f.number(high)} are listed as open through the day.`,
  fewer: (f: Format, n: number, from: number, to: number) =>
    `${f.number(n)} fewer ${n === 1 ? "is" : "are"} listed as open at ${f.time(to)} than at ${f.time(from)}.`,
  more: (f: Format, n: number, from: number, to: number) =>
    `${f.number(n)} more ${n === 1 ? "is" : "are"} listed as open at ${f.time(to)} than at ${f.time(from)}.`,
  /** The nights the clocks change: the picture keeps its 24 hours of the wall clock. */
  forward: (f: Format, from: number, to: number) =>
    `The clocks go forward at ${f.time(from)}: there is no ${f.time(from)} to ${f.time(to)}.`,
  back: (f: Format, from: number, to: number) =>
    `The clocks go back at ${f.time(to)}: ${f.time(from)} to ${f.time(to)} comes twice and is drawn once.`,
};
