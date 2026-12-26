import { dayNumber, weekday } from "../../hours/dates.ts";
import type { Format } from "../format.ts";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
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

export const clock = {
  /** The first, large figure; then what follows it. */
  countRest: (f: Format, listed: number, time: string, date: string) =>
    `of ${f.number(listed)} ${f.plural(listed, { one: "toilet", other: "toilets" })} listed as open at ${time}, ${dateLabel(date)}`,
  share: (percent: number, minutes: number) =>
    `${percent}% of the streets are within ${minutes} minutes of one.`,
  legend: {
    open: "listed as open",
    unsure: "hours not known",
    rest: "nothing listed as open",
  },
  age: (days: number) => `The list is ${days} days old.`,
  dead: (days: number) => `The list is ${days} days old, so nothing is lit.`,
  holiday: (name: string) => `Public holiday: ${name}.`,
  slider: "Time of day",
  day: "Day",
  today: "Today",
  tomorrow: "Tomorrow",
  play: "Play the day",
  stop: "Stop",
  now: "Now",
  filters: "Filters",
  here: "This corner's day: solid when a toilet is listed as open within reach, broken when only hours not known",
  /** One computed sentence about the day. */
  nothingAtAll: "Nothing is listed as open on this day.",
  peak: (time: string) => `Most are listed as open at ${time}.`,
  shut: (time: string, share: string) =>
    `By ${time} ${share} of those are listed as shut.`,
  steady: (time: string) => `Nothing changes much until ${time}.`,
  flat: "Nothing changes much through the day.",
  shares: {
    half: "half",
    twoThirds: "two thirds",
    threeQuarters: "three quarters",
    nineTenths: "nine in ten",
  },
};
