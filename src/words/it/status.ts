import type { Status } from "../languages.ts";

/** Flip `finished` only when tests/words/languages.test.ts passes for this language with it on. */
export const status: Status = {
  finished: true,
  same: [
    "app.wordmark",
    "app.menu",
    "app.languages.en",
    "app.languages.fr",
    "app.languages.de",
    "app.languages.es",
    "app.languages.it",
    "sentence.countries.at",
    "sentence.countries.au",
    "toilet.no",
    "toilet.osm.title",
    "dark.files.csv",
    "dark.files.json",
    "how.numbers.link",
    "how.credits.author",
    "how.credits.authorUrl",
    "know.home.heading",
  ],
};
