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
    "app.lost.names.hongkong",
    "app.lost.names.tokyo",
    "app.lost.names.madrid",
    "app.lost.names.amsterdam",
    "app.lost.names.toronto",
    "app.lost.names.sydney",
    "app.lost.names.chicago",
    "app.lost.names.losangeles",
    "app.lost.names.boston",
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
