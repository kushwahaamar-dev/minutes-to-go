# Minutes to go

A free web page that answers one question about a city: where can I be, at this hour, and still have a public toilet listed as open a few minutes' walk away?

You choose the minutes and the hour. Every street within that walk of a toilet the city's own list gives as open is drawn in ink. Drag the clock into the evening and the toilets shut one after another, and the ink withdraws. In New York almost all of it goes. In Paris and Berlin the middle stays.

![New York at 11 pm: the streets within ten minutes of a toilet the city lists as open](docs/picture.png)

The page never says that a toilet is open. It says what a list says, which list, and from which day. How the rules work, and what is known to be wrong with each list, is on the page "How we know" (`/how`) and in [docs/how.md](docs/how.md).

Made by [Amar Kushwaha](https://amarkushwaha.com).

## How it works

There is no server. The site is static files.

- `public/streets/<city>.<hash>.bin` holds one city's streets, water, parks, names, places to search for and the toilets that are only on OpenStreetMap.
- `lists/<city>.json` holds the city's own list, reduced to one format, with the owner, licence and credit line. Only this file can light a street.
- A worker reads both and works out, for a moment and a number of minutes, how far each street is from the nearest toilet listed as open (`src/engine`). The page draws the answer with its own WebGL layer (`src/map`).
- `src/hours` says what a list says about a toilet at a date and a minute. `src/know` writes the plain HTML of every page when the site is built, from the lists alone.
- After the page and a city's two files have loaded, using the map makes no request. The content security policy allows connections to this site only. The address keeps the settings after the `#`, which browsers do not send.

`docs/build.md` explains the folders, the store and the address.

## Run it

You need Node 22.18 or later.

```
npm install
npm run dev                       # http://127.0.0.1:5173, any city address works
npx vitest run                    # unit tests
npx tsc -b && npx prettier --check .
npm run build                     # dist/: one index.html for each page, sitemap.xml, robots.txt
python3 tests/browser/clock.py    # needs the build and Python Playwright
python3 tests/browser/address.py
node scripts/numbers.ts           # makes docs/numbers.json again from the files the site serves
node scripts/readme.ts            # makes the table of figures below again
```

## The data

| What                         | Where it comes from                                 | Licence                                |
| ---------------------------- | --------------------------------------------------- | -------------------------------------- |
| Streets, water, parks, names | OpenStreetMap, as street files in `public/streets/` | ODbL 1.0, © OpenStreetMap contributors |
| The lists of toilets         | One public list for each city, in `lists/`          | Each list keeps its owner's licence    |
| The code                     | This repository                                     | MIT, see `LICENSE`                     |

The street files are an adapted OpenStreetMap database and are available under the ODbL. The lists carry their owners' licences, and every list file names its owner, licence, credit line and the days it was taken and last changed. The wording of each licence and the sentence that grants reuse are in [data/lists/LICENCES.md](data/lists/LICENCES.md). The Paris file is itself an adapted ODbL database and stays under the ODbL.

The cities that are in, with the list that lights each:

<!--cities-->

| City          | List and owner                                                                                                                                             |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Berlin        | Öffentliche Toiletten, Senatsverwaltung für Mobilität, Verkehr, Klimaschutz und Umwelt Berlin                                                              |
| Bologna       | Bagni pubblici, Comune di Bologna                                                                                                                          |
| Brisbane      | Public Toilets in Brisbane, Brisbane City Council (from the National Public Toilet Map, Australian Government Department of Health, Disability and Ageing) |
| Cologne       | Öffentliche Toiletten Köln, AWB Abfallwirtschaftsbetriebe Köln                                                                                             |
| Freiburg      | Öffentliche Toiletten in Freiburg i. Br., Stadt Freiburg im Breisgau, Immobilienmanagement Freiburg (IMF)                                                  |
| Hong Kong     | FEHD facility and service locations (map type: Public Toilets), Food and Environmental Hygiene Department, Hong Kong                                       |
| Lyon          | Toilettes publiques de la commune de Lyon, Ville de Lyon                                                                                                   |
| Munich        | WC-Standorte der Landeshauptstadt München, Landeshauptstadt München                                                                                        |
| New York      | Public Restrooms, City of New York, NYC Open Data                                                                                                          |
| Paris         | Toilettes publiques, Ville de Paris                                                                                                                        |
| Rostock       | Toiletten (Standorte der Toiletten in der Hanse- und Universitätsstadt Rostock), Hanse- und Universitätsstadt Rostock (OpenData.HRO)                       |
| San Francisco | San Francisco Public Bathrooms and Water Fountains, City and County of San Francisco, DataSF                                                               |
| Strasbourg    | Lieux - Toilettes publiques, Ville et Eurométropole de Strasbourg                                                                                          |
| Vienna        | Öffentliche WC Anlagen Standorte Wien, Stadt Wien                                                                                                          |
| Wellington    | WCC Public Toilets, Wellington City Council                                                                                                                |

<!--/cities-->

Cities that were looked at and left out, with the reason, are in `data/lists/LICENCES.md` and on the page "Your city is not here".

## Add a city

A city gets in when its own list covers the whole city, has readable opening hours for at least 60 percent of the toilets on it that anyone may use, that work and that are more than a urinal, has a licence that allows reuse, and was changed in the last year or is a register kept live. Without a list there is no city.

1. Read the licence text and write down the sentence that grants reuse, the credit line it asks for and the date you read it, in `data/lists/LICENCES.md`.
2. Write an adapter in `data/lists/cities/<id>.ts` that fetches the list and returns toilets in the format of `src/core/types.ts`. Hours go through `data/lists/hours.ts`; add real strings from the list to `tests/lists/hours-cases.ts` first. Add the adapter to `data/lists/cities/index.ts`.
3. Run `node data/lists/refresh.ts <id>`. It writes `lists/<id>.json`. It refuses a new list that has more than 2 percent of its toilets outside the box, that is more than a fifth larger or smaller than the old one, or whose readable share of hours fell by more than 10 points. `--force` takes it anyway.
4. Count the share of readable hours among the entries that could light a street: working, open to anyone, more than a urinal. It must be at least 60 percent. `tests/lists/cities.test.ts` counts this for every list in `lists/` and `/how` says the rule in one sentence. A city with fewer than 50 such toilets is called short on `/how` and on its page, and is never called a map of the city.
5. Give the city a time zone and public holidays in `src/hours/holidays.ts`, and check the holidays against an official calendar the way `tests/hours/holidays.test.ts` does.
6. Add the city to `data/streets/cities.json`: the border relations, a box around it, the name, the address (`slug`) and an extract name. Make its street file with the commands in `data/streets/README.md`. Name the file `<id>.<first 8 hex digits of its SHA-256>.bin` and put it in `public/streets/`.
7. Add the city's English name to `src/words/en/cities.ts` and its country to `src/sentence/places.ts` (and the country's name to `src/words/en/sentence.ts` if it is new). If English is written with am and pm there, or the American way, add it to `TWELVE_HOUR` or `AMERICAN` in `src/words/format.ts`: distances are in feet and miles for a reader in the United States, and where the reader's country is not known, for a city there.
8. Look for a second source for the entries the list gives as open at night, write the verdicts to `lists/checked/<id>.json`, and add the city to `tests/night.test.ts`.
9. Run `node scripts/numbers.ts`, then `node scripts/readme.ts`, then `npx vitest run`, `npx tsc -b` and `npm run build`. The city page, the row in `/how` and the sitemap are made from the files.
10. Write anything that is known to be wrong with the list in `src/words/en/how.ts`, under `lists.known`.

## Add a language

A language is a folder `src/words/<lang>/` with the same files as `src/words/en/`, each exporting the same shape. Start by copying a part (`sentence.ts`, `cities.ts` and `units.ts` are done in all three as examples), translate it, and add it to `index.ts` of the folder. Until the language is finished the English words stand in for what is missing, and the language is not offered.

- The sentence with the controls is one template with two slots, `{minutes}` and `{city}`, so a language puts them where its grammar wants them. `cities.ts` gives each city's name and the form that goes in the `{city}` slot ("à Paris", "au Havre").
- Plurals go through `f.plural(n, forms)` with every form the language needs (`one`, `few`, `many`, `other`). Dates and weekdays come from `Intl` through `f.dayLong`, `f.dayShort` and `f.weekday`. Times follow the language and the city in `src/words/format.ts`. No sentence is glued together from pieces.
- `npx vitest run tests/words` compares the folder with English: the same keys, the same arguments, nothing missing, nothing left in English. Set `finished: true` in `status.ts` when it passes. Then the menu offers the language and the build writes `/<lang>/<city>` for every city, with `hreflang` between the languages and one canonical address each.

## Limits

- A list is only as good as its owner. Where a second source was found, the check is in `docs/night.md`. For most entries none was found.
- The walk is along streets and paths from OpenStreetMap at one pace. It leaves out traffic lights, queues, stairs and slopes, and the step-free filter is about the toilet. Listed toilets that no street joins are counted per city on `/how`.
- Public holidays are rules by city, checked against official calendars for 2026 to 2030.
- Nobody went to a door. The checks of the night say what a page said on 26 December 2026.
- A list older than 45 days is called old. Older than a year, nothing is lit.
- The pages are in English. French, German and Spanish are started (`src/words/fr`, `de`, `es`) and are offered only when they are finished.

## The figures

<!-- prettier-ignore-start -->
<!--figures-->
| City | On the list | 04:00 | 14:00 | 16:00 | 18:00 | 21:00 | 23:00 |
|---|--:|--:|--:|--:|--:|--:|--:|
| Berlin | 523 | 307 | 367 | 364 | 351 | 314 | 307 |
| Bologna | 21 | 6 | 12 | 11 | 10 | 6 | 6 |
| Brisbane | 584 | 108 | 497 | 497 | 460 | 143 | 115 |
| Cologne | 178 | 69 | 85 | 81 | 78 | 71 | 69 |
| Freiburg | 15 | 0 | 14 | 14 | 14 | 11 | 0 |
| Hong Kong | 803 | 773 | 773 | 773 | 773 | 773 | 773 |
| Lyon | 137 | 0 | 109 | 109 | 108 | 105 | 34 |
| Munich | 233 | 12 | 154 | 154 | 142 | 136 | 109 |
| New York | 1,097 | 7 | 746 | 241 | 145 | 65 | 15 |
| Paris | 601 | 151 | 409 | 409 | 398 | 393 | 165 |
| Rostock | 62 | 12 | 32 | 31 | 25 | 13 | 12 |
| San Francisco | 205 | 3 | 180 | 179 | 178 | 7 | 3 |
| Strasbourg | 45 | 11 | 23 | 23 | 21 | 14 | 11 |
| Vienna | 258 | 143 | 165 | 165 | 151 | 146 | 143 |
| Wellington | 87 | 20 | 72 | 72 | 71 | 34 | 21 |

Toilets that each city's own list gives as open, on Wednesday 23 December 2026. Urinal-only entries are left out.
<!--/figures-->
<!-- prettier-ignore-end -->

All figures on the site come from `docs/numbers.json`, which `scripts/numbers.ts` makes from the files the site serves, or are counted in front of you from the lists.
