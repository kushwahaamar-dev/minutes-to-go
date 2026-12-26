import type { Status } from "../languages.ts";

/** Flip `finished` only when tests/words/languages.test.ts passes for this language with it on. */
export const status: Status = {
  finished: true,
  same: [
    "app.wordmark",
    "app.languages.en",
    "app.languages.fr",
    "app.languages.de",
    "app.languages.es",
    "know.home.heading",
    "how.credits.author",
    "how.credits.authorUrl",
    "how.numbers.link",
    "dark.files.csv",
    "dark.files.json",
    "sentence.countries.at",
    "sentence.countries.au",
    "sentence.countries.cn",
    "toilet.no",
    "toilet.osm.title",
  ],
};
