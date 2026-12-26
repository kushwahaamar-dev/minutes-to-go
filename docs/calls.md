# The calls and the traps

What the parts say to each other, and what has gone wrong before. The contract itself is `src/core/types.ts`.

## What is in the folders

- `public/streets/<city>.<hash>.bin` is a city's streets, water, parks, names, search places and OpenStreetMap toilets.
- `lists/<city>.json` is the city's own list. It is the only thing that lights a street.
- `virtual:cities` lists the cities with their file addresses. `scripts/site-files.ts` makes it, serves `lists/` in dev and copies it into the build.
- `src/city` reads the street file, `src/engine` works out the reach in a worker, `src/hours` says what a list says about a moment, `src/map` draws, `src/app` puts them together.

## The calls

```ts
const engine = createClient(); // starts the worker
const map = create(element, whitePaper); // our camera and our street layer
const streets = await readStreets(bytes); // bytes of the .bin
const network = await engine.load(streets, list); // list is the parsed lists/<city>.json
map.setCity(streets, network);

const need = { minutes: 5, pace: 1.2, stepFree: false, free: false, baby: false };
const moment = now(list.city); // the city's own clock: { date, minute }
const reach = await engine.reach(moment, need); // counts and street lengths
map.show(reach, need); // lights the streets

const day = await engine.day(moment.date, need); // the clock chart, 96 quarter hours
const here = await engine.here(x, y, moment, need); // a corner: nearest toilets, its own day
const path = await engine.path(x, y, here.near[0].toilet, need); // the way to a door
map.choose({ corner: { x, y }, path, toilet });

map.onTap(({ x, y, toilet }) => {}); // toilet is set when a mark was hit
map.setTheme(bluePaper, 700);
map.fit();
map.flyTo(x, y, zoom);
map.picture(w, h, view);
```

`x` and `y` are world positions (`WORLD` in `src/core/types.ts`), the same ones taps give you.

## Traps

- **Catch `Superseded`.** While one `reach` or `here` is running, a newer call rejects the older one. Ignore the rejection and keep the newer answer.
- **Never write "is open".** A toilet is listed as open, by a named list, on a date. `Reach.states` and `Near.state` say what the list says. The rules are in `src/hours/state.ts`.
- **Count what the card shows.** `reach.count` leaves out urinal-only entries and entries that fail the filters. `unsure` includes toilets that are only on OpenStreetMap. The page divides by the list's own toilets.
- **Checked entries.** `toilet.check` holds what a second source said (`lists/checked/`). A `contradicted` entry is never open, and its card shows `check.words` with the source and date.
- **List age.** Past `STALE_DAYS` (45) the page says so where the numbers are. Past 365 the engine lights nothing.
- **Dates.** Pass the city's date, not the browser's. `now(city)` does that. Public holidays and seasons follow the date, so `engine.day` for another date gives another chart.
- **Hong Kong** has no public holidays in the rules, because every working entry there says 24 hours. Add them before listing anything else for it.
- **Fetch addresses.** Use `import.meta.env.BASE_URL + city.streets`.
- **No requests after loading.** The content security policy is `connect-src 'self'`. Fonts come from `public/fonts`. Do not add tile servers, analytics or a font host.
- **The first picture.** `readCoarse` and `coarseEnd` in `src/city` give a rough city from the first part of a file; `src/app/Frame.tsx` draws it while the rest streams in.
- **Memory.** The worker holds the network and the search tables, about 25 to 75 MB for New York. The map keeps its own copy of the street pieces.
- **The map draws marks and labels on a 2D canvas** over the streets. They are not DOM elements, so the nearest-toilets list is how a screen reader gets the same information. Keep it.
