import { dayNumber, weekday } from "../../hours/dates.ts";
import type { Format } from "../format.ts";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEEKDAYS_LONG = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "Wed 23 Dec" */
export const dateLabel = (date: string) => {
  const [, month, day] = date.split("-").map(Number) as [number, number, number];
  return `${WEEKDAYS[weekday(dayNumber(date))]} ${day} ${MONTHS[month - 1]}`;
};

/** "Wednesday 23 December" */
export const dayLabel = (date: string) => {
  const [, month, day] = date.split("-").map(Number) as [number, number, number];
  return `${WEEKDAYS_LONG[weekday(dayNumber(date))]} ${day} ${MONTHS_LONG[month - 1]}`;
};

/** The weekday and the number in a square of the calendar. */
export const dayParts = (date: string) => ({
  weekday: WEEKDAYS[weekday(dayNumber(date))]!,
  number: Number(date.slice(8)),
});

export const clock = {
  /** The large figure is followed by this, then the time, then the date. */
  countRest: (f: Format, open: number, listed: number) =>
    `of ${f.number(listed)} ${f.plural(listed, { one: "toilet", other: "toilets" })} ${open === 1 ? "is" : "are"} listed as open at`,
  /** The share comes first, in bold. */
  shareRest: (minutes: number) => `of the streets are within ${minutes} minutes of one.`,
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
    n === 1 ? "One square is one toilet." : `One square is ${f.number(n)} toilets.`,
  /** The days that can be chosen. */
  day: "Day",
  days: "Choose a day",
  today: "Today",
  tomorrow: "Tomorrow",
  closeDays: "Close",
  /** A square of the calendar, read out: the day, then its holiday if it has one. */
  square: (day: string, holiday: string | null) => (holiday ? `${day}, ${holiday}` : day),
  /** The line under the calendar, one for each holiday in the two weeks. */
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
