export const app = {
  wordmark: "Minutes to go",
  menu: "Menu",
  find: "Find a place",
  close: "Close",
  back: "Back",
  /** Lowers a sheet to its bar so that the clock under it can be moved, and raises it again. */
  lower: "Clock",
  raise: "Details",
  skip: "Read the figures as text",
  /** Items of the menu. */
  pages: {
    how: "How we know",
    afterDark: "After dark",
    missing: "Your city is not here",
  },
  /** Said once when an address named something that is no page: the city it opened instead. */
  lost: {
    place: (name: string, city: string) =>
      `There is no page for ${name} yet. This is ${city}.`,
    other: (city: string) => `There is no such page. This is ${city}.`,
    /** Places people are likely to try, by their name in letters only. */
    names: {
      london: "London",
      hongkong: "Hong Kong",
      tokyo: "Tokyo",
      madrid: "Madrid",
      rome: "Rome",
      amsterdam: "Amsterdam",
      barcelona: "Barcelona",
      toronto: "Toronto",
      sydney: "Sydney",
      chicago: "Chicago",
      losangeles: "Los Angeles",
      boston: "Boston",
      zurich: "Zurich",
      prague: "Prague",
      brussels: "Brussels",
      lisbon: "Lisbon",
    } as Record<string, string>,
  },
  language: "Language",
  /** In the menu: what this device keeps, and the way to make it forget. */
  memory: {
    kept: "This device remembers your last city, minutes and filters, never a position or an hour.",
    forget: "Forget them",
    forgotten: "Nothing is remembered on this device.",
  },
  languages: {
    en: "English",
    fr: "Français",
    de: "Deutsch",
    es: "Español",
    it: "Italiano",
  },
  noscript: "This map needs JavaScript. The figures for each city are written out below.",
};
