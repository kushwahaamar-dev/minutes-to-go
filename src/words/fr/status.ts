import type { Status } from "../languages.ts";

/** Flip `finished` only when tests/words/languages.test.ts passes for this language with it on. */
export const status: Status = {
  finished: true,
  same: [
    "app.wordmark",
    "app.menu",
    "sentence.countries.fr",
    "map.creditLicence",
    "map.osm",
    "app.languages.en",
    "app.languages.fr",
    "app.languages.de",
    "app.languages.es",
    "dark.files.csv",
    "dark.files.json",
    "know.home.heading",
    "toilet.osm.title",
    "how.numbers.link",
    "how.credits.author",
    "how.credits.authorUrl",
  ],
};
