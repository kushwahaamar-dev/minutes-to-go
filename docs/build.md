# How the site is built

One page for everybody who works on it. The contract between the data and the engine is `src/core/types.ts`; the rules for what a list may say are in `docs/calls.md` and the brief.

## Run it

```
npm install
npm run dev                       # http://127.0.0.1:5173, any city address works
npx vitest run                    # unit tests
npx tsc -b && npx prettier --check .
npm run check                     # everything, then a table of sizes and times against the budgets
npm run build                     # dist/: one index.html for each page, 404.html, sw.js
python3 tests/browser/clock.py    # needs the build; moves the clock, checks count, share and picture fall
python3 tests/browser/address.py  # needs the build; addresses, city change, back button, corner kept
python3 tests/browser/history.py  # needs the build; back and forward with a corner or a toilet in the address
node scripts/serve.ts 44350       # dist/ with the headers of vercel.json: what the browser tests run against
node scripts/numbers.ts           # makes docs/numbers.json again from the files the site serves
```

The browser tests start `vite preview` on their own port and stop only that one. They use Python Playwright with cached Chromium (`--use-angle=metal`) and Pillow and numpy.

## Type

`public/fonts` holds eight files and `strong.css`, all made by `scripts/make-fonts.py` from the variable masters in `data/fonts` (`scripts/make-fonts.sh` cuts those from the fontsource files). Each family has its plain letters and its accents, each in two weights: Newsreader at 420 (with its kerning) and 620, Schibsted Grotesk at 450 and 700 (without kerning, which at 11 to 16 px changes no line by more than a pixel). The first weight and the accents a page uses are in the first load (`index.html`). The second weight is not: `src/load/idle.ts` adds `fonts/strong.css` once the first city is on screen, and until then bold text is the first weight thickened by the browser. Accents load only for text that has them, and ahead of use only when the city's names have some or the page is not English. The first load without the street file is measured by `tests/browser/first.py` (budget 100 kB).

## Cities on and off

`data/streets/cities.json` has an entry for each city. An entry with an `off` line (the reason) is switched off: `scripts/site-files.ts` leaves it out of the build and the sitemap, and the nightly job (`published()` in `data/lists/cities/index.ts`) and `node data/lists/refresh.ts` with no name leave its list alone. Hong Kong is off because the terms of its list make the user indemnify the government (see the launch notes); its adapter and the tests on made-up entries stay, but `lists/hongkong.json`, its street file, its share picture and its figures are not in the repository. To switch a city on: take the `off` line out of `cities.json`; run `node data/lists/refresh.ts hongkong` to write its list; make its street file with the commands in `data/streets/README.md` and put it in `public/streets/`; run `node scripts/numbers.ts` and `node scripts/readme.ts`; run `python3 scripts/previews/previews.py` for its picture; build.

`first` in the cities the page is built with (`virtual:cities`) marks the cities that make a good first picture: a list of at least 100 toilets and at least a quarter of the streets within 10 minutes of one at 14:00 on the Wednesday, both from `docs/numbers.json`. The front page opens the one of those whose clock is nearest the visitor's.

## Pages

`/` (becomes the city nearest the visitor's time zone among those with a good first picture, see below), `/<city>` (`/new-york`, `/paris`, ...), `/after-dark`, `/how`. `scripts/pages.ts` writes one `index.html` for each at build time, with its own title, description and plain HTML from `src/know`. The same script bundle starts on all of them and reads `location`.

## Folders and who owns them

| Folder                                | Is                                                                                           | Owner            |
| ------------------------------------- | -------------------------------------------------------------------------------------------- | ---------------- |
| `src/app`                             | the frame: store, address, history, layout, `Frame.tsx` that gives each part its props       | frame            |
| `src/look`                            | colours by day and night, type, space: CSS variables and the map's two themes                | look             |
| `src/light`                           | the sun at a city: sunrise, sunset, darkness from 0 to 1                                     | light            |
| `src/words`                           | every visible string, `en/<part>.ts`, and `format.ts` for figures, times, distances, plurals | each part        |
| `src/map`                             | the map, its themes, `MapView.tsx` (buttons, credit, camera)                                 | map              |
| `src/clock`                           | the count, the skyline clock, the legend, the sentence about the day                         | clock            |
| `src/sentence`                        | the sentence with its controls, the wordmark, find and menu buttons                          | sentence         |
| `src/corner`                          | the sheet for a corner and the card for a toilet                                             | corner           |
| `src/find`                            | place search, your position                                                                  | find             |
| `src/filters`                         | step-free, free, changing table, slow walk                                                   | filters          |
| `src/front`                           | the house front: one window for each toilet                                                  | front            |
| `src/dark`                            | the page `/after-dark`                                                                       | dark             |
| `src/share`                           | the picture to save and the link                                                             | share            |
| `src/load`                            | what stands over the map while a city loads or fails                                         | load             |
| `src/how`                             | the page `/how`                                                                              | how              |
| `src/know`                            | the plain HTML, title and description of every page, made at build time                      | know             |
| `src/engine`, `src/city`, `src/hours` | reach, the file format, what a list says about a moment                                      | not changed here |
| `data/`, `lists/`, `public/streets/`  | making the city and list files                                                               | not changed here |

A part is a folder with `index.ts` that exports its components and the type of their props (`props.ts`). The frame passes props from the store; a part never reads the store. If a part needs another figure, add it to the props type and say so, then the frame gives it. Words come from `useSpeech()` (`const { w, f } = useSpeech()`): `w` is `src/words/en/*`, `f` formats.

## The store (`src/app/store.ts`, state in `state.ts`)

The store is the only thing that talks to the engine. It asks for `reach` (the picture), `day` (the clock), `here` (a corner) and `path` (the way to a door) when what they depend on changes, keeps the newest answer of each kind, ignores `Superseded`, and drops any answer that arrives after a newer question or after the city changed (`tests/app/store.test.ts`).

| Field                          | Changed by                                                                                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `page`                         | `setPage`, `restore` (links, back button)                                                                                                  |
| `city`                         | `setCity`, `restore`; clears everything that belongs to the old city                                                                       |
| `minutes`, `pace`              | `setMinutes`, `setSlow`                                                                                                                    |
| `date`, `minute`, `follow`     | `setDate`, `setMinute` (both stop following), `now`, `tick` (every 30 s)                                                                   |
| `stepFree`, `free`, `baby`     | `setFilter`                                                                                                                                |
| `corner`, `toilet`, `sheet`    | `chooseCorner`, `chooseToilet`, `openSheet`, `closeSheet`; the nearest toilet is chosen when `here` arrives, unless the visitor picked one |
| `lang`                         | `setLang`                                                                                                                                  |
| `today`, `dark`, `sun`         | worked out: the city's date, and `src/light` for the city, date and minute                                                                 |
| `status`, `error`              | city load and engine failures                                                                                                              |
| `streets`, `list`, `network`   | the city's files, after `load`                                                                                                             |
| `reach`, `day`, `here`, `path` | engine answers, see above                                                                                                                  |

`dark` is the one number for how dark it is. It moves the paper from white to blue in 48 steps, for the page (`paperAt`, CSS variables on the root) and for the map (`themeAt`); ink, windows and the seal colour never change. Two typefaces: `--text` (Newsreader) for sentences, headings, names and running text, `--plain` (Schibsted Grotesk) for figures, times, controls, facts and map names; the class `fact` sets the second. Swap the simple version in `src/light/index.ts` for a better one: keep `sunTimes` and `darkness` as they are called.

## The address (`src/app/address.ts`, `history.ts`)

The city is the path. Everything else is after the `#`, which browsers do not send: `m` minutes, `d` date, `t` time, `stepfree`, `free`, `baby`, `slow`, `at=x,y` corner, `toilet=<id>` the toilet whose card is open (the id from the list or from the street file; looked up when the city has loaded, and dropped when the city does not have it). A clock that follows the present leaves `d` and `t` out. Reading is defensive: junk, input over 600 characters, unknown cities, dates outside today and the next 13 days are left out. A change of city or page is `pushState`, so the back button works; every other change is `replaceState`. A click on a link to one of our own pages is followed without loading the page again.

The page makes no request after it has loaded, except a city's two files when the city changes and the lists for `/how` and `/after-dark`. The content security policy is `connect-src 'self'`.

Sheets (`src/corner/Sheet.tsx`) that the visitor opens add a history entry (`{sheet: true}` in `history.ts`), so the back button closes them and goes no further; closing with the button, Escape or a drag steps that entry back. A sheet that an address opens (a link, back, forward, a reload) lives in the entry of that address and adds none, because a new entry would cut off the entries ahead of it; closing it rewrites the entry without the corner (`linked` in `history.ts`). A corner found by position has `located: true` and is never written to the address, so a position cannot reach the history or a shared link. `hereFor` in the store keeps the moment and minutes a corner's answer was asked for, so the sheet's sentence says what it was asked and is asked again when the clock moves. Search (`src/find`) builds its index in small steps while the page is idle (`warmIndex`); every named street in the city file becomes a place (`streets.ts`).

## The layout

Phone: sentence (two lines for every city and number of minutes; the metres stand in the list of choices), map (at least 54 percent of 740 px), count and clock (at most 250 px), in a grid. Laptop (900 px and wider): map left, a 380 px column right with the large figure on its own line and its two sentences under it, the clock along the bottom. A phone on its side (landscape and under 480 px high) takes the laptop's order in small: the column 250 to 330 px wide, the day 64 px high with its buttons beside it, sheets filling the column. On a phone held upright a sheet is an overlay at most half the height, and always covers the figure and the clock whole (`--lower`, measured in `Frame.tsx`, is the height of both; the sheet is at least that tall). A lowered corner or toilet sheet stands on top of them, so the day and the filters can be changed while the corner stays. The text beside the figure has a hidden copy of its widest form under it, so the map does not change its height while the hour moves (`tests/browser/layout.py` drags the hour through the day in four cities at 360 and 390 px). The day is chosen in a calendar of two rows of seven squares (`src/clock/Days.tsx`, a radio group); one press sets the day and keeps the hour. `Frame.tsx` measures how far the sheet reaches into the map and calls `map.setInsets`, so `fit` and `flyTo` aim at what can be seen. Names on the map are at most 6 on a phone and 10 on a laptop. The water and the places a visitor knows (`src/map/known.ts`, one list for each city, checked against the city's file by `tests/map/known.test.ts`) come first, then districts, parks and stations. A name is drawn whole or not at all: it keeps clear of the open marks, the credit, the two buttons, the sheet, the edges of the map and the line the map says over an empty view (`map.keepClear`), and it may stand beside its place when the place is crowded. Names take the room of the small marks under them, and of the open ones too when the city is so far out that its windows are a sample. When no toilet listed as open is in view, one line on the map names the nearest, says how far and which way, and offers to show it together with the view, or all of them (`onEmpty`, `showWithView`, `showOpen`); the large figure is a button that does the second. A corner stands where its walk begins: when the finger was more than 15 m from that joint the store moves the corner onto it (`onStreet` in `store.ts`). `reveal` keeps the corner, the toilet and the way at least 40 px from the sheet, measured against the camera as it is.

## Add a string

1. Put it in `src/words/en/<part>.ts` as a string, or a small function for anything with a figure, time, distance or plural; take `f: Format` as the first argument and use `f.number`, `f.count`, `f.time`, `f.distance`, `f.plural`.
2. Use it as `w.<part>.<name>` in the component.
3. Words: sentence case, "listed as open" and never "is open", no exclamation marks, no dashes for effect.

A new language is the folder `src/words/<lang>/` with the same shape as `en`, loaded only when it is asked for (`src/words/languages.ts`); `README.md` says how to add one and when it is offered. The sentence with the controls is one template with two slots, plurals go through `f.plural`, dates through `Intl` (`f.dayLong`), and times follow the language and the city (`format.ts`). The language is the first segment of the address of a static page: `/de/berlin`.

## Tests

`tests/app` (address, store, cities, toilet in the address), `tests/look.test.ts` (contrast of both palettes, theme blending), `tests/light.test.ts`, `tests/words.test.ts`, `tests/clock.test.ts`, and the older tests of the engine, hours, lists and street files. `tests/browser` are the browser checks above, `languages.py LANG` (walks two cities of one language at three sizes by day and night, and the /how and /after-dark pages: pictures, cut-off text, English left behind; not part of `npm run check`), and `layout.py` (map height while the hour moves, two lines of sentence, sheets and the figure). Tests that measure time scale their limit with `busyFactor()` (`tests/busy.ts`), and `vitest.config.ts` gives every test 30 s, because the machine is shared.

## The house front, /after-dark, shared pictures, previews and the mark

- `src/front`: one window for each toilet on the list. `order.ts` puts them west to east in columns (north on top inside a column), the same at every hour. `layout.ts` works in whole device pixels (`sizeOf`, `layoutOf`, `fitSize`, `slotAt`). `Front.tsx` is the canvas with the pointer and arrow keys: pointing shows which toilet it is, a tap or Enter calls `onPick`. `drawFront` draws into any 2D context, which is how the pictures use it.
- `src/dark`: the page. The clock is the lead's `Skyline` without a day, so the paper and the geometry are the same code. The paper follows the mean sunset and sunrise of the cities shown. Everything is for the Wednesday in `docs/numbers.json`, not for today, because the shares of streets exist only for that day. A tap on a window goes to `/<city>#t=HH:MM&at=x,y`, which is today's date at that hour, not the Wednesday. The cities stand in the order of how many windows change between 14:00 and 23:00 (`src/dark/order.ts`); the comparison picture shows the eight that look most unlike each other. Windows under six device pixels are solid cells (`SOLID_BELOW` in `src/front/layout.ts`). The picture of one city is framed by `src/share/frame.ts` so that its lit share is within two points of the city's figure.
- `src/share`: `Share.tsx` is only the buttons (share sheet where the browser can send files, download elsewhere, copy the link). What it draws comes from `drawCard` (one city) or `drawCompare` (at most eight cities in equal tiles, `tiles.ts`; which eight is `mostDifferent` in `src/dark/order.ts`). `withoutPosition` takes `at` out of the link, and `CityMap.picture` leaves the corner and the way out of the picture.
- `scripts/previews/previews.py` makes `public/share/*.png` from the built site (`npm run build`, run it, build again). `scripts/previews/icons.py` makes the favicon, app icons, maskable icon and `site.webmanifest`.
- `tests/browser/dark.py` runs the clock to 23:00 and checks paper, windows, tooltip, tap, files, the saved picture, and that no corner is in the picture or the link.

## Loading, offline, headers and the night

**First picture.** A city's own page starts its street file and list with a small inline script (`scripts/early.ts`, its hash is in the policy of `vercel.json`; a preload would be fetched twice by WebKit), and `src/load/fetch.ts` takes the answers from it. `src/load/fetch.ts` reads the file as a stream; when it is whole, `engine.open` (`src/engine`) hands it to the engine's worker, which decodes it, builds the network and gives the page both the streets and the network, so the page's own thread does no decoding (marks `city:bytes` when the file is in and `city:opened` when the page has the answer; `scripts/` and `tests/browser/first.py` read them); when the first part is in (`coarseEnd`), `readCoarse` gives the rough city, the store keeps it in `state.coarse`, and the map draws it (`CityMap.setCoarse`, `src/map/coarse.ts`: the big roads as a network with no toilets). The whole city replaces it on the same card without moving the camera. `tests/browser/first.py` measures both pictures on 4G (170 ms, 9 Mbit/s) with a processor four times slower; the app sets the marks `city:rough` and `city:lit`.

**Failures.** `getBytes` turns every way a file can come wrong into one of six problems (`unreachable`, `missing`, `server`, `page`, `cut`, `damaged`), each with one sentence in `src/words/en/load.ts` and a "Try again". Nothing is kept after a failure. Leaving a city aborts its downloads; an answer that arrives after the city changed is dropped by the store.

**Offline.** `scripts/sw.js` becomes `dist/sw.js` (`scripts/service-worker.ts` fills in the file names). The app's own files are saved when the worker installs, in a cache named for the build. Street files (named by content) and lists are saved as they are used, in `kept`. Pages and lists go to the network first and fall back to the saved copy after 6 s or without a network; a list that came from the saved copy sets `state.savedOn` and the page says how old it is. A new worker waits until the old pages are closed, so an open page keeps the files it started with; the old cache is deleted when the new worker takes over. A full or refused store never breaks an answer. In one visit a list is fetched at most once a day (`loadList`).

**Headers.** `vercel.json` is the one source. The content security policy, framing, referrer and permissions headers go on pages, code and the service worker; typefaces and data carry only their caching. `scripts/serve.ts` serves `dist/` with exactly these rules (clean addresses, brotli); `tests/vercel.test.ts` and `tests/browser/ways.py` check them. An unknown address gets `404.html`, which is the app and moves to a real address.

**The night.** `.github/workflows/lists.yml` runs `scripts/nightly.ts`: refresh every list (a list that lost a fifth is refused, a city that fails keeps its file), `scripts/numbers.ts`, build, tests; then one commit, only when something changed and none was made today. An adapter with `byHand` (a list no script can fetch) is left alone and named as "BY HAND" in the report, a source that fails is named at the end and never stops the others, and cities switched off are not touched. It uses only the repository's token. The schedule is commented out until launch. `node scripts/nightly.ts --record DIR` keeps every answer, `--recorded DIR` replays them without a network: that is the dry run.
