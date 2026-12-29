# How it is checked

For a reader who wants to repeat the work. The page `/how` says the same for everybody else, and its figures are made from the same files. Where this file gives a number, the command that makes it is next to it.

## The question and the rule

For a city, a date, a minute and a number of minutes, which streets are within that walk of a toilet that the city's own list gives as open at that minute?

A toilet is `open` when `state()` in `src/hours/state.ts` says so. Reading that function top to bottom is the whole rule:

1. A list older than 365 days lights nothing: every toilet is `unsure`. The age is counted from the day we last read the list (`list.fetched`), not from the owner's last change. A list that is a live register, such as Cologne's, is therefore not old while the nightly job keeps reading it.
2. A toilet that is not working is `out`.
3. A toilet that is only on OpenStreetMap, whose access is not `public`, or whose hours were not read is `unsure`.
4. On a public holiday of the city, a toilet whose list does not say `same` for holidays is `shut` if the list says `shut` and `unsure` otherwise, unless its hours cover every minute of every day.
5. Otherwise the hours of the date's season decide `open`, or `shut`, or `unsure` where the season only hints ("open later seasonally").
6. A toilet that is urinal-only, or that a second source contradicted (`lists/checked/`), is never `open`. It is `unsure`.

The engine (`src/engine`) joins each toilet to the nearest street within 60 m, never across water and never across a road nobody may walk along (`data/streets/barriers.ts`), and to a second street where the list file says so (`alsoOn`: the address names it, it runs almost as near, and the two meet only more than 60 m on; `data/lists/street.ts`). It then finds the walking distance from every joint to the nearest `open` toilet and to the nearest `unsure` one, at 1.2 m a second or 0.8. A toilet counts for a street only when it stays `open` from the minute of setting out until arrival (`lasting()` in `src/engine/engine.ts`), so one that shuts at 18:00 lights 216 m around it at 17:57 and nothing at 18:00. A filter (step-free, free, changing table) removes a toilet the list says does not have the property and turns an `open` one into `unsure` when the list is silent. Step-free also stops the walk from using lines of kind `steps`. A corner's walk begins at the nearest joint of a street piece that leads somewhere (joined to at least 3 km of street, or the longest piece; `src/engine/starts.ts`), and when that finds nothing listed as open, at the nearest joint of each other piece within 60 m. The sheet says so when that joint is more than 15 m from the place chosen. A corner lists at most five toilets, none beyond 45 minutes unless it is the only one listed as open, and writes the way as streets, turns and metres from the line that is drawn (`src/engine/ways.ts`). Nothing is added for lights, queues, stairs or slopes.

## Which cities are taken

A city is taken when its own list covers the whole city, has a licence that allows reuse, is kept by the city or the operator (not by volunteers) and changed in the last year or is a live register. And at least 60 percent of the entries that could light a street must have hours the reader can read. Those are the working entries that are open to anyone and are not a urinal only: partner cafés, customers-only toilets and urinals are in neither number. `tests/lists/cities.test.ts` counts this for every city and prints the figure in the test name; `data/lists/LICENCES.md` has the cities that were looked at and left out, with their numbers.

`/how` says the rule in one sentence (`how.rules.rule` in `src/words/en/how.ts`) and counts the same entries in its table, `tests/know/how.test.ts` checks that the two agree for every city. A list with fewer than 50 toilets that can light a street (`SHORT_LIST` in `src/know/facts.ts`) is called short: its row on `/how` and its own page say how many there are, how many of them are listed as open at 23:00, and that this is not a map of the city. Bologna, Freiburg, Strasbourg and Rostock are in that case today. `/how` has one folded row for each city (`<details>`); the page the build writes has them all open, so that it reads without a script, and a link such as `/how#list-paris` opens its row.

Two reading rules apply in every city. An entry whose list says its hours "may vary", "may change" or are "subject to" something we cannot see is not read, and counts as hours not known. Where a list gives hours for some months and says nothing about the rest of the year, the rest is hours not known (`unsure`), never shut. New York's 8 am to 4 pm rule is the exception: it rests on the Parks Department's own definition of its seasons.

## What is not in the walk

The walk has one pace for everybody. The step-free filter is about the toilet, and the walk then avoids the steps that OpenStreetMap has mapped. A way with a kerb, a slope or a broken lift is not known to it. A listed toilet with no street within 60 m, or only across a barrier, has `Network.joint` below 0: it is counted and never lights anything. `scripts/numbers.ts` counts these for each city and `/how` prints the figure.

## What the page does with a position

`tests/know/privacy.test.ts` reads the source and fails when any of these stops being true: `geolocation` appears only in `src/find/locate.ts`; `fetch` appears only in `src/app/files.ts` and takes no address that is not the site's own; storage is used in one file, `src/app/remember.ts`, for the last city, the minutes and the filters, and nothing uses `sessionStorage`, `indexedDB`, cookies or `sendBeacon`; `index.html` carries `connect-src 'self'`; the picture to save does not use the corner. The browser tests `tests/browser/clock.py` and `address.py` check in a real browser that moving the clock and the minutes makes no request.

One thing the code does that a reader should know: a corner you choose, also from your position, goes into the address as `at=x,y` after the `#`. Browsers do not send the part after the `#`, and `/how` says that a link you copy carries it.

## The attacks

Each of these was written to make the rule fail, against real lists, and then fixed or recorded.

- **Entries the engine calls open against their own sources** (`tests/attack/lists.test.ts`). Every case is an entry whose own source text, read again on 26 December 2026, says it cannot be used. The engine lit Hong Kong toilets with a note "Suspension Period: Until Further Notice" or "permanently closed with effect from 31.12.2026"; New York entries whose notes say that security will grant access or that a key is needed; a Vienna toilet with a bare "Wintersperre" that was read as April to October; "Sonn- und Feiertag geschlossen" read as open on a Sunday; two windows in one string ("6am - 1am, 7am - 10pm") merged into the wider one. All are fixed and the tests keep them fixed.
- **A holiday that falls on a weekend** (`tests/attack/holidays.test.ts`): Christmas Day 2027 is a Saturday and is still that day in New York; Easter Sunday is a holiday in Austria; 26 December is not called Boxing Day in Berlin and Munich.
- **Where a toilet is joined** (`tests/engine/attach.test.ts`, `barriers.test.ts`, `hand.test.ts`). The attach test was written against the real files and failed on Paris, where a sanisette above the covered Canal Saint-Martin was not joined to its street. The fixes: covered water is not water, and a street that ends on a road for cars only is not joined to a toilet across it. The same tests keep New York gas stations on parkways from being joined to the paths across them, and a library joined.
- **The hours reader** (`tests/lists/hours.test.ts`): 266 strings taken from the real lists, each with the answer written by hand. `tests/hours/year.test.ts` paints every minute of 2027 and 2028 the slow way for twenty odd timetables and compares.
- **The second reader** (`tests/attack/reader/`): a reader of the raw hours strings written from the brief before the engine's reader was read, compared quarter hour by quarter hour with the engine. It says "cannot read" for anything it is unsure of, so a difference is a mistake of the engine or a string it gives up on. Re-fetching the sources needs the network, so its comparison was not re-run for this document.
- **A library typo.** The New York list prints the Tuesday and Thursday hours of public library branches as "10:00 pm - 7:00 pm". A reader that takes an end before the start as a night would light them at night. Ours refuses the range, and a second source contradicts each of them.

## The comparisons

- **Engine against a slow solver.** `tests/slow/solver.ts` finds the same answers with plain code. `tests/engine/random.test.ts` builds random towns (3,000 by default, `TOWNS=n` to change it) with water, roads for cars only, steps and filters, and compares states, counts, who is joined and every joint's distance within 1.5 m. `tests/real.test.ts` does the same on pieces of the real Paris and New York files: 14 windows of 600 m around a random toilet, four random needs each.
- **Three views, one story.** `tests/engine/consistency.test.ts` checks that the clock, a corner and the map tell the same story, and that the same input gives the same answer twice.
- **Holidays against official calendars.** `tests/hours/holidays.test.ts` compares our rules, year by year from 2026 to 2030, with the US Office of Personnel Management, gov.uk, the French state's calendar, and the city calendars of Vienna and Munich, read on 26 December 2026. Berlin and some later years are checked by hand and say so.
- **The city's own clock.** `tests/hours/clock.test.ts` moves through the days the clocks change in Paris and New York.
- **Street files.** `data/streets/proof.ts` takes 1,000 random pairs up to 1.1 km apart and compares the walk on the folded network with the walk on the unfolded one.
- **The night.** `docs/night.md` is the check of what the lists give as open late, entry by entry, against pages that someone other than the owner wrote. The verdicts are in `lists/checked/<city>.json` and the counts are printed on `/how` from those files.

## The figures

`docs/numbers.json` is made by `node scripts/numbers.ts` from the files the site serves: for a Wednesday, a Saturday and a Sunday, each hour, the number of toilets in each state and the share of street length within 3, 5 and 10 minutes, with and without the step-free filter. It also holds, for each city, how many listed toilets no street joins and the date of the street extract. `/how`, the city pages and the tables in the README are made from it and from the lists, and `tests/know/pages.test.ts` and `tests/know/readme.test.ts` fail when they stop agreeing.

## What could not be checked

- Nobody went to a door. A verdict says what a page said on one day.
- The second reader's comparison was not repeated for this document.
- For 119 of the 125 sampled entries in Paris, Berlin, Vienna, Munich and Lyon, no second source was found (`docs/night.md`). Any sentence about those cities at night rests on the list.
- No test runs the page on a real phone. The browser tests use desktop Chromium with the real graphics card.
