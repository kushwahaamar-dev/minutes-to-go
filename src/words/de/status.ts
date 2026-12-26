import type { Status } from "../languages.ts";

/** Flip `finished` only when tests/words/languages.test.ts passes for this language with it on. */
export const status: Status = {
  finished: true,
  same: [
    "app.wordmark",
    "app.raise",
    "sentence.countries.cn",
    "know.city.nameCol",
    "app.languages.en",
    "app.languages.fr",
    "app.languages.de",
    "app.languages.es",
    "toilet.kinds.park",
    "toilet.osm.title",
    "map.osm",
    "dark.files.csv",
    "dark.files.json",
    "how.credits.author",
    "how.credits.authorUrl",
    "how.numbers.link",
    "know.home.heading",
  ],
};
