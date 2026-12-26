export const how = {
  title: "How we know",
  intro:
    "This page says what the numbers on the map mean, where each list comes from and how old it is.",
  rules: {
    title: "What listed as open means",
    items: [
      "A toilet is listed as open when the city's own list has it, working, for anyone to use, and its listed hours for that date and minute say it is open.",
      "Hours not known covers a toilet with no hours, with hours we cannot read, a café or front desk where you ask, a customers-only toilet and every toilet that is only on OpenStreetMap. On a public holiday it covers everything except toilets listed around the clock, unless the list itself says something about holidays.",
      "Listed as shut means the listed hours say it is closed at that moment.",
      "Nothing is listed as open is the dark part of the map. It does not mean there is no toilet.",
    ],
  },
  distance: {
    title: "Distance",
    text: "Walking distance along streets and paths from OpenStreetMap, at 1.2 metres a second, or 0.8 for a slow walk. Nothing is added for lights, stairs or queues. A walk of 10 minutes is 720 metres.",
  },
  lists: {
    title: "The lists",
    row: (title: string, owner: string, licence: string, fetched: string) =>
      `${title}, kept by ${owner}. Licence: ${licence}. Taken on ${fetched}.`,
    stale:
      "A list older than 45 days is marked where the numbers are. Older than a year, nothing is lit.",
    loading: "Loading the lists.",
  },
  numbers: {
    title: "The numbers",
    text: "Every figure on the site is worked out from the lists in this page or when the site is built. The figures for a Wednesday, a Saturday and a Sunday are in one file.",
    link: "docs/numbers.json",
  },
  left: {
    title: "Cities that were looked at",
    items: [
      "London: 33 percent of the working entries have readable hours, under the 60 percent a city needs.",
      "Edinburgh and York: hours for about a quarter of the entries.",
      "The Hague: the record carries no licence.",
      "Canberra: the licence is not confirmed, and about 54 percent of the hours are readable.",
      "Melbourne, Helsinki, Adelaide and Barcelona: the lists have no opening hours.",
      "Zurich, Sydney, Amsterdam, Seoul and Taipei: not checked, because a server did not answer or no list was found.",
    ],
  },
  privacy: {
    title: "What this page sends",
    text: "Nothing. After the page and a city's files have loaded, using the map makes no request. Where you are, what you looked at and what you chose stay in this page. The address keeps its settings after the #, which browsers do not send.",
  },
  missing: {
    title: "Your city is not here",
    text: "A city is taken when its own list covers the whole city, gives readable opening hours for at least 60 percent of its working entries, has a licence that allows reuse, and was changed in the last year or is a live register. The list is kept by the city or by whoever runs the toilets.",
    letter: "A short text to send to a council:",
    letterText:
      "Please publish the public toilets of the city as open data, with opening hours for each day, under a licence that allows reuse, and keep the file up to date.",
  },
};
