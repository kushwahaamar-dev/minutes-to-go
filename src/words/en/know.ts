export const know = {
  city: {
    title: (name: string) => `Public toilets listed as open late in ${name}`,
    description: (name: string, count: string, time: string, day: string) =>
      `${name}'s own list has ${count} public toilets listed as open at ${time} on ${day}. The count for every hour of that day, and each toilet with its address and hours.`,
    heading: (name: string) => `Public toilets listed as open late in ${name}`,
    intro: (name: string, owner: string, listed: string, day: string) =>
      `${name}'s own list, kept by ${owner}, has ${listed} public toilets. The tables below say what it lists for ${day}, the next Wednesday that is not a public holiday.`,
    source: (credit: string) => `Source: ${credit}`,
    howLink: "How we know",
    byHour: (day: string) => `Toilets listed as open, hour by hour, on ${day}`,
    hour: "Hour",
    listedAsOpen: "Listed as open",
    hoursNotKnown: "Hours not known",
    lateTitle: (time: string, day: string) => `Listed as open at ${time} on ${day}`,
    nameCol: "Name",
    whereCol: "Where",
    hoursCol: "Hours on the list",
    none: "None.",
  },
  home: {
    title:
      "Minutes to go: where you can be and still have a toilet listed as open nearby",
    description:
      "Choose a city and a time. Streets within a short walk of a toilet that the city's own list gives as open are lit.",
    heading: "Minutes to go",
    text: "Choose a city, an hour and how many minutes you will walk. Streets within that walk of a toilet the city's own list gives as open are lit.",
    cities: "Cities",
  },
  afterDark: {
    title: "After dark: public toilets listed as open at night, city by city",
    description:
      "The cities at the same hour on one clock. Each window is a public toilet on the city's own list.",
    heading: "After dark",
    text: "Each city on its own list, at the same hour. The page needs JavaScript to move the clock.",
  },
  how: {
    title: "How we know: the rules, the lists and the numbers behind Minutes to go",
    description:
      "What listed as open means, how a walk is measured, where each city's list comes from, how old it is and what is known to be wrong with it.",
  },
};
