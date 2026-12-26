import type { Format } from "../format.ts";

export const know = {
  city: {
    title: (name: string) => `Public toilets listed as open late in ${name}`,
    description: (name: string) =>
      `The number of ${name}'s public toilets that the city's own list has listed as open at each hour of a weekday, and the ones listed as open at night.`,
    heading: (name: string) => `Public toilets listed as open late in ${name}`,
    intro: (name: string, owner: string, listed: number, f: Format) =>
      `${name}'s own list, kept by ${owner}, has ${f.number(listed)} public toilets. This is what it says for a weekday.`,
    byHour: "Toilets listed as open, by hour",
    hour: "Hour",
    listedAsOpen: "Listed as open",
    lateTitle: (time: string) => `Listed as open at ${time}`,
    nameCol: "Name",
    whereCol: "Where",
    hoursCol: "Listed hours",
    none: "None.",
  },
  home: {
    title:
      "Minutes to go: where you can be and still have a toilet listed as open nearby",
    description:
      "Choose a city and a time. Streets within a short walk of a toilet that the city's own list lists as open are lit.",
    heading: "Minutes to go",
    text: "Choose a city, an hour and how many minutes you will walk. Streets within that walk of a toilet the city's own list lists as open are lit.",
    cities: "Cities",
  },
  afterDark: {
    title: "After dark: public toilets listed as open at night, city by city",
    description:
      "Seven cities at the same hour on one clock. Each window is a public toilet on the city's own list.",
    heading: "After dark",
    text: "Each city on its own list, at the same hour. The page needs JavaScript to move the clock.",
  },
  how: {
    title: "How we know: the rules, the lists and the numbers behind Minutes to go",
    description:
      "What listed as open means, how distance is measured, and where each city's list comes from and how old it is.",
    heading: "How we know",
    text: "What the numbers mean, where each list comes from and what the page does not know.",
  },
};
