import type { ComponentChildren, RefObject } from "preact";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import cities from "virtual:cities";
import { Clock, Count, Legend } from "../clock/index.ts";
import { CornerTitle, Sheet, ToiletName, streetsAt, tongueOf } from "../corner/index.ts";
import {
  ActiveFilters,
  DroppedFilters,
  Filters,
  filterCounts,
  silentFilters,
} from "../filters/index.ts";
import { placeInCity, position, type Fix, type Refused } from "../find/locate.ts";
import type { Beyond } from "../find/props.ts";
import { STALE_DAYS, DEAD_DAYS, listAgeDays } from "../hours/age.ts";
import { Load, Offline } from "../load/index.ts";
import { afterLit } from "../load/idle.ts";
import { useLazy } from "../load/lazy.ts";
import { paperAt } from "../look/index.ts";
import { MapView } from "../map/MapView.tsx";
import { heartOf } from "../map/hearts.ts";
import type { CityMap, Insets } from "../map/index.ts";
import { mercatorX, mercatorY } from "../map/view.ts";
import { Sentence } from "../sentence/index.ts";
import type { Size } from "../share/index.ts";
import { SpeechContext, speech, useSpeech } from "../words/context.ts";

import { project } from "../engine/geo.ts";
import { withLanguage } from "../words/choose.ts";
import { cityName } from "../words/index.ts";
import { writeAddress } from "./address.ts";
import { listedIndexes } from "./derive.ts";
import { datesFrom } from "./cities.ts";
import { loadList, loadNumbers, type Numbers } from "./files.ts";
import { elsewhere } from "./where.ts";
import { MINUTES, PACE, needOf, type CityInfo } from "./state.ts";
import { useStore, useStoreActions } from "./useStore.ts";
import { WORLD, type CityList } from "../core/types.ts";
import "./app.css";
import { observeSize } from "./observe.ts";

const NONE: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

/** How far the sheet reaches up into the map, measured, so the map knows what it can show. */
function useCovered(
  map: RefObject<HTMLElement | null>,
  sheet: RefObject<HTMLElement | null>,
  key: unknown,
) {
  const [insets, setInsets] = useState(NONE);
  useEffect(() => {
    const measure = () => {
      const m = map.current?.getBoundingClientRect();
      const s = sheet.current?.getBoundingClientRect();
      const bottom = m && s ? Math.max(0, Math.round(m.bottom - s.top)) : 0;
      const covers = !!s && !!m && s.width >= m.width * 0.9;
      setInsets((old) => {
        const next = covers && bottom > 0 ? { ...NONE, bottom } : NONE;
        return old.bottom === next.bottom ? old : next;
      });
    };
    measure();
    const observer = observeSize(measure);
    if (map.current) observer.observe(map.current);
    if (sheet.current) observer.observe(sheet.current);
    return () => observer.disconnect();
  }, [key]);
  return insets;
}

/** How tall the figure and the clock are together, measured. A sheet that opens over them covers all of it or none. */
function useLower(
  frame: RefObject<HTMLElement | null>,
  figures: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => {
      const f = figures.current?.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      if (f) el.style.setProperty("--lower", `${Math.round(box.bottom - f.top)}px`);
    };
    measure();
    const observer = observeSize(measure);
    observer.observe(el);
    if (figures.current) observer.observe(figures.current);
    const bottom = el.querySelector(".bottom");
    if (bottom) observer.observe(bottom);
    return () => observer.disconnect();
  }, []);
}

/** How the filters can stand in the laptop's column: whole, close together, or behind their button. */
const FILTER_ROOMS = ["whole", "close", "button"];

/** The sentences above the filters can grow by a line with the hour. This much and the empty space under the last row take it. */
const SPARE_PX = 12;

/** Gives the filters the first form that the column does not cut. */
function useFilterRoom(
  frame: RefObject<HTMLElement | null>,
  changes: readonly unknown[],
) {
  useLayoutEffect(() => {
    const el = frame.current;
    const column = el?.querySelector<HTMLElement>(".column");
    const filters = el?.querySelector<HTMLElement>(".inline-filters");
    if (!el || !column || !filters) return;
    const fit = () => {
      // an open sheet stands in their place, so there is nothing to measure
      if (el.dataset.sheet) return;
      for (const room of FILTER_ROOMS) {
        el.dataset.filters = room;
        if (filters.offsetTop + filters.offsetHeight + SPARE_PX <= column.clientHeight)
          break;
      }
    };
    fit();
    void document.fonts.ready.then(fit);
    const observer = observeSize(fit);
    observer.observe(column);
    return () => observer.disconnect();
  }, changes);
}

function useLists(on: boolean) {
  const [lists, setLists] = useState<
    { id: string; name: string; lat: number; lon: number; list: CityList }[] | null
  >(null);
  const [numbers, setNumbers] = useState<Numbers | null>(null);
  useEffect(() => {
    if (!on || lists) return;
    void Promise.all(
      cities.map(async (c) => ({
        id: c.id,
        name: cityName(c.id),
        lat: c.lat,
        lon: c.lon,
        list: (await loadList(c)).list,
      })),
    ).then(setLists);
    void loadNumbers().then(setNumbers);
  }, [on]);
  return { lists, numbers };
}

/** The language the plain HTML of this page was written in. */
const builtIn = document.documentElement.lang;

export function Frame() {
  const store = useStoreActions();
  const s = useStore((state) => state);
  const [mapHandle, setMapHandle] = useState<CityMap | null>(null);
  const [afterDarkness, setAfterDarkness] = useState(0);
  const [message, setMessage] = useState<Refused | "looking" | null>(null);
  const [beyond, setBeyond] = useState<{ fix: Fix; place: Beyond } | null>(null);
  /** The position of somebody who chose to open the city they are in: placed as soon as that city is here. */
  const arriving = useRef<{ fix: Fix; city: string } | null>(null);
  const mapBox = useRef<HTMLDivElement>(null);
  const sheetBox = useRef<HTMLElement | null>(null);
  const frameBox = useRef<HTMLDivElement>(null);
  const figuresBox = useRef<HTMLDivElement>(null);
  const t = useMemo(() => speech(s.lang, s.city), [s.lang, s.city]);
  const neutral = useMemo(() => speech(s.lang, ""), [s.lang]);
  const info = cities.find((c) => c.id === s.city) as CityInfo;
  const heart = heartOf(info.id, info);
  const { w, f } = t;
  const insets = useCovered(mapBox, sheetBox, s.sheet);
  useLower(frameBox, figuresBox);
  useFilterRoom(frameBox, [t, s.sheet]);
  const lists = useLists(s.page !== "map");
  const compare = useMemo(
    () => ({
      numbers: lists.numbers,
      lists: lists.lists?.map((c) => ({ ...c, name: w.cities.name(c.id) })) ?? null,
    }),
    [lists, w],
  );
  const cityChoices = useMemo(
    () => cities.map((c) => ({ id: c.id, name: w.cities.name(c.id) })),
    [w],
  );
  const darkPage = useLazy(() => import("../dark/index.ts"), s.page === "after-dark");
  const howPage = useLazy(() => import("../how/index.ts"), s.page === "how");
  const cards = useLazy(
    () => import("../corner/card.ts"),
    s.sheet === "corner" || s.sheet === "toilet",
  );
  const finder = useLazy(() => import("../find/Find.tsx"), s.sheet === "find");
  const cityList = useLazy(() => import("../sentence/Cities.tsx"), s.sheet === "city");
  const menu = useLazy(() => import("./Menu.tsx"), s.sheet === "menu");
  const sharePart = useLazy(() => import("../share/index.ts"), s.sheet === "share");

  useEffect(() => {
    document.documentElement.dataset.page = s.page;
    document.documentElement.lang = s.lang;
    // The plain text under the frame is written in the language the page was built in; in another one it would be read out wrongly.
    const plain = document.getElementById("plain");
    if (plain) plain.hidden = s.lang !== builtIn;
  }, [s.page, s.lang]);

  const paper = paperAt(
    s.page === "map" ? s.dark : s.page === "after-dark" ? afterDarkness : 0,
  );
  useEffect(() => {
    document.documentElement.style.cssText = paper;
  }, [paper]);

  useEffect(() => {
    // After the first lit picture and the city's file, so that using the map asks for nothing: the parts
    // a sheet needs, then the search index, which is built in small steps.
    if (s.streets && s.reach) {
      const streets = s.streets;
      afterLit(() => {
        void import("../corner/card.ts");
        void import("../sentence/Cities.tsx");
        void import("./Menu.tsx");
        void Promise.all([import("../find/Find.tsx"), import("../find/search.ts")]).then(
          ([, search]) => search.warmIndex(streets),
        );
      });
    }
  }, [s.streets, s.reach !== null]);

  const centre = useMemo(
    () => ({
      x: mercatorX(info.lon) * WORLD,
      y: mercatorY(info.lat) * WORLD,
    }),
    [info],
  );
  const listed = useMemo(() => (s.network ? listedIndexes(s.network) : []), [s.network]);
  const need = needOf(s);
  const metresPerMinute = s.pace * 60;
  const age = s.list ? listAgeDays(s.list, s.date) : 0;
  const dates = useMemo(() => datesFrom(s.today), [s.today]);

  const silent = useMemo(
    () => (s.network ? silentFilters(s.network.toilets) : []),
    [s.network],
  );
  const counts = useMemo(
    () =>
      s.network && s.reach
        ? filterCounts(s.network.toilets, s.reach.states, {
            stepFree: s.stepFree,
            free: s.free,
            baby: s.baby,
          })
        : null,
    [s.network, s.reach, s.stepFree, s.free, s.baby],
  );
  const cornerStreets = useMemo(
    () =>
      s.network && s.streets && s.here && s.here.joint >= 0
        ? streetsAt(s.network, s.streets.names, s.here.joint)
        : [],
    [s.network, s.streets, s.here],
  );

  const picture = useMemo(() => {
    if (!sharePart || !mapHandle || !s.reach || !s.network) return null;
    const front = listed.map((i) => s.network!.toilets[i]!);
    const metres = s.reach.metres;
    const card = {
      city: w.cities.name(s.city),
      day: f.dayShort(s.date),
      time: f.time(s.minute),
      open: f.number(s.reach.count.open),
      listed: f.number(listed.length),
      minutes: s.minutes,
      streets: f.percent(
        metres.all > 0 ? metres.open / metres.all : 0,
        w.clock.shareFrom === "",
      ),
      dark: s.dark,
      toilets: front,
      states: listed.map((i) => s.reach!.states[i]!),
      map: (width: number, height: number) =>
        mapHandle.picture(
          width,
          height,
          sharePart.shareView(
            {
              network: s.network!,
              reach: s.reach!,
              minutes: s.minutes,
              pace: s.pace,
              stepFree: s.stepFree,
              heart,
            },
            width,
            height,
          ),
        ),
    };
    return {
      name: `minutes-to-go-${info.slug}`,
      title: `${card.city}, ${card.day}, ${card.time}`,
      draw: (size: Size) => sharePart.drawCard(card, size, t.w),
    };
  }, [
    mapHandle,
    s.reach,
    s.network,
    s.city,
    s.date,
    s.minute,
    s.minutes,
    s.pace,
    s.stepFree,
    s.dark,
    t,
    sharePart,
  ]);

  const goTo = async () => {
    if (!s.streets) return;
    // The sheet that says what happens to the position is in view while it is asked for.
    store.openSheet("find");
    setMessage("looking");
    setBeyond(null);
    const fix = await position();
    if (typeof fix === "string") return setMessage(fix);
    const placed = placeInCity(s.streets, fix.lat, fix.lon, fix.accuracy);
    if (typeof placed !== "string") {
      setMessage(null);
      return store.chooseCorner({ ...placed, located: true });
    }
    const place =
      placed === "outside"
        ? elsewhere(cities as CityInfo[], s.city, fix.lat, fix.lon)
        : null;
    if (place?.kind === "in") {
      setMessage(null);
      setBeyond({
        fix,
        place: {
          kind: "in",
          city: w.cities.name(place.city.id),
          onOpen: () => {
            arriving.current = { fix, city: place.city.id };
            store.setCity(place.city.id);
          },
        },
      });
    } else if (place?.kind === "near") {
      setMessage(null);
      setBeyond({
        fix,
        place: { kind: "near", city: w.cities.name(place.city.id), metres: place.metres },
      });
    } else setMessage(placed);
  };

  useEffect(() => {
    const coming = arriving.current;
    if (!coming || coming.city !== s.city || !s.streets) return;
    arriving.current = null;
    const { fix } = coming;
    const placed = placeInCity(s.streets, fix.lat, fix.lon, fix.accuracy);
    if (typeof placed !== "string") store.chooseCorner({ ...placed, located: true });
    else {
      store.openSheet("find");
      setMessage(placed);
    }
  }, [s.streets, s.city]);

  useEffect(() => {
    if (s.sheet === "find") return;
    setMessage(null);
    setBeyond(null);
  }, [s.sheet]);

  if (s.page === "after-dark")
    return (
      <SpeechContext.Provider value={neutral}>
        <Back />
        {darkPage && (
          <darkPage.Dark
            cities={compare.lists}
            numbers={compare.numbers}
            link={location.href}
            onDark={setAfterDarkness}
            addressOf={(city, toilet, minute) => {
              const [x, y] = project(toilet.lon, toilet.lat);
              const { path, hash } = writeAddress(
                {
                  page: "map",
                  city,
                  minutes: s.minutes,
                  pace: PACE.normal,
                  date: s.today,
                  minute,
                  follow: false,
                  stepFree: false,
                  free: false,
                  baby: false,
                  corner: { x, y },
                  lang: s.lang,
                },
                cities as CityInfo[],
              );
              return path + hash;
            }}
          />
        )}
      </SpeechContext.Provider>
    );
  if (s.page === "how")
    return (
      <SpeechContext.Provider value={neutral}>
        <Back />
        {howPage && (
          <howPage.How cities={compare.lists} numbers={compare.numbers} date={s.today} />
        )}
      </SpeechContext.Provider>
    );

  const tongue = tongueOf(s.city);
  const chosen = s.toilet !== null ? s.network?.toilets[s.toilet] : undefined;
  const sheet = s.sheet;
  const near = s.here?.near.find((n) => n.toilet === s.toilet) ?? null;
  const moment = { date: s.date, minute: s.minute };

  const filtersBlock = (
    <Filters
      stepFree={s.stepFree}
      free={s.free}
      baby={s.baby}
      slow={s.pace < 1}
      counts={counts}
      silent={silent}
      speed={PACE}
      time={f.time(s.minute)}
      minutes={s.minutes}
      metres={{ normal: s.minutes * PACE.normal * 60, slow: s.minutes * PACE.slow * 60 }}
      onStepFree={(on) => store.setFilter("stepFree", on)}
      onFree={(on) => store.setFilter("free", on)}
      onBaby={(on) => store.setFilter("baby", on)}
      onSlow={store.setSlow}
    />
  );

  const content = (() => {
    if (!sheet) return null;
    if (sheet === "find")
      return (
        finder && (
          <finder.Find
            streets={s.streets}
            centre={centre}
            city={w.cities.name(s.city)}
            message={message}
            beyond={beyond?.place ?? null}
            onPick={(spot) => store.chooseCorner({ x: spot.x, y: spot.y })}
            onLocate={goTo}
          />
        )
      );
    if (sheet === "city")
      return (
        cityList && (
          <cityList.Cities
            cities={cityChoices}
            city={s.city}
            onPick={(id) => {
              store.setCity(id);
            }}
          />
        )
      );
    if (sheet === "menu")
      return (
        menu && (
          <menu.Menu
            lang={s.lang}
            onLang={store.setLang}
            onShare={() => store.openSheet("share")}
          />
        )
      );
    if (sheet === "filters") return filtersBlock;
    if (sheet === "share")
      return sharePart && <sharePart.Share link={location.href} picture={picture} />;
    if (sheet === "toilet" && chosen && s.list)
      return (
        cards && (
          <cards.ToiletCard
            toilet={chosen}
            list={s.list}
            moment={moment}
            near={near}
            pace={s.pace}
            joined={s.network!.joint[s.toilet!]! >= 0}
            osm={
              chosen.from === "list"
                ? cards.mappedBeside(chosen, s.streets?.mapped ?? [])
                : null
            }
          />
        )
      );
    if (sheet === "corner" && s.network)
      return (
        cards && (
          <cards.Corner
            here={s.here}
            asked={
              s.hereFor && {
                moment: s.hereFor.moment,
                minutes: s.hereFor.need.minutes,
                pace: s.hereFor.need.pace,
              }
            }
            toilets={s.network.toilets}
            chosen={s.toilet}
            way={s.path}
            onChoose={store.chooseToilet}
            tongue={tongue}
            moved={s.corner?.moved ?? null}
          />
        )
      );
    return null;
  })();

  const titles: Record<string, ComponentChildren> = {
    find: w.find.title,
    city: w.sentence.citiesTitle,
    menu: w.app.wordmark,
    filters: w.clock.filters,
    share: w.share.title,
    corner: <CornerTitle w={w} streets={cornerStreets} tongue={tongue} />,
    toilet: chosen ? <ToiletName w={w} toilet={chosen} tongue={tongue} /> : "",
  };

  return (
    <SpeechContext.Provider value={t}>
      <div class="frame" ref={frameBox} data-sheet={sheet ?? ""} data-status={s.status}>
        <div class="column">
          <div class="head">
            <Sentence
              city={s.city}
              cityName={w.cities.name(s.city)}
              minutes={s.minutes}
              minuteChoices={MINUTES}
              metresPerMinute={metresPerMinute}
              onCity={() => store.openSheet("city")}
              onMinutes={store.setMinutes}
              onFind={() => store.openSheet("find")}
              onMenu={() => store.openSheet("menu")}
            />
            <Legend />
            <ActiveFilters
              stepFree={s.stepFree}
              free={s.free}
              baby={s.baby}
              slow={s.pace < 1}
              slowSpeed={PACE.slow}
              onChange={() => store.openSheet("filters")}
            />
            <DroppedFilters dropped={s.dropped} />
            {s.lost !== null && (
              <p class="active-filters" role="status">
                {w.app.lost.names[s.lost]
                  ? w.app.lost.place(w.app.lost.names[s.lost]!, w.cities.name(s.city))
                  : w.app.lost.other(w.cities.name(s.city))}
              </p>
            )}
          </div>
          <div class="figures" ref={figuresBox}>
            <Count
              reach={s.reach}
              day={s.day}
              listed={listed.length}
              date={s.date}
              minute={s.minute}
              minutes={s.minutes}
              onShowOpen={() => mapHandle?.showOpen()}
              age={age > STALE_DAYS ? { days: age, dead: age > DEAD_DAYS } : null}
            />
          </div>
          <div class="inline-filters">{filtersBlock}</div>
          <Sheet
            kind={sheet}
            about={`${s.toilet ?? ""}/${s.corner ? `${s.corner.x},${s.corner.y}` : ""}`}
            title={titles[sheet ?? ""] ?? ""}
            closeLabel={sheet === "toilet" && s.corner ? w.app.back : w.app.close}
            lowering={
              sheet === "corner" || sheet === "toilet"
                ? { lower: w.app.lower, raise: w.app.raise }
                : undefined
            }
            onClose={store.closeSheet}
            home={() => mapBox.current?.querySelector<HTMLElement>("[role=application]")}
            boxRef={sheetBox}
          >
            {content}
          </Sheet>
        </div>
        <div class="map" ref={mapBox}>
          <MapView
            coarse={s.coarse}
            streets={s.streets}
            network={s.network}
            reach={s.reach}
            nothing={w.map.nothing(f.time(s.minute))}
            need={need}
            dark={s.dark}
            corner={s.corner}
            toilet={s.toilet}
            path={s.path}
            insets={insets}
            centre={heart}
            credit={s.list?.list ?? null}
            onTap={(tap) =>
              tap.toilet !== null
                ? store.chooseToilet(tap.toilet)
                : store.chooseCorner(tap)
            }
            onLocate={goTo}
            onMap={setMapHandle}
          />
          {s.status === "loading" && (
            <Load status="loading" city={w.cities.name(s.city)} />
          )}
          {s.status === "failed" && (
            <Load
              status="failed"
              city={w.cities.name(s.city)}
              problem={s.problem ?? "damaged"}
              onRetry={store.retry}
            />
          )}
          {s.savedOn && s.list && (
            <Offline
              date={s.list.list.fetched.slice(0, 10)}
              days={listAgeDays(s.list, s.today)}
            />
          )}
        </div>
        <div class="bottom">
          <Clock
            day={s.day}
            date={s.date}
            minute={s.minute}
            follow={s.follow}
            dates={dates}
            dark={s.dark}
            city={s.city}
            cityName={w.cities.name(s.city)}
            listed={listed.length}
            reach={s.reach}
            sun={s.sun}
            cornerDay={s.here?.day ?? null}
            onMinute={store.setMinute}
            onDate={store.setDate}
            onNow={store.now}
            onFilters={() => store.openSheet("filters")}
          />
        </div>
      </div>
    </SpeechContext.Provider>
  );
}

function Back() {
  const { w, lang } = useSpeech();
  return (
    <a class="back" href={withLanguage(lang, "/")}>
      {w.app.wordmark}
    </a>
  );
}
