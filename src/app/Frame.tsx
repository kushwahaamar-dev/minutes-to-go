import type { RefObject } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import cities from "virtual:cities";
import { Clock, Count, Legend } from "../clock/index.ts";
import { Corner, ToiletCard } from "../corner/index.ts";
import { Filters } from "../filters/index.ts";
import { Find, locate } from "../find/index.ts";
import { STALE_DAYS, DEAD_DAYS, listAgeDays } from "../hours/index.ts";
import { Load, Offline } from "../load/index.ts";
import { useLazy } from "../load/lazy.ts";
import { paperAt } from "../look/index.ts";
import { MapView } from "../map/MapView.tsx";
import { around } from "../map/framing.ts";
import type { CityMap, Insets } from "../map/index.ts";
import { fitView } from "../map/view.ts";
import { Sentence } from "../sentence/index.ts";
import { SpeechContext, speech, useSpeech } from "../words/context.ts";
import { cityName } from "../words/index.ts";
import { cityBounds, listedIndexes } from "./derive.ts";
import { datesFrom } from "./cities.ts";
import { loadList, loadNumbers, type Numbers } from "./files.ts";
import { Menu } from "./Menu.tsx";
import { MINUTES, needOf, type CityInfo } from "./state.ts";
import { useStore, useStoreActions } from "./useStore.ts";
import type { CityList } from "../core/types.ts";
import "./app.css";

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
    const observer = new ResizeObserver(measure);
    if (map.current) observer.observe(map.current);
    if (sheet.current) observer.observe(sheet.current);
    return () => observer.disconnect();
  }, [key]);
  return insets;
}

function useLists(on: boolean) {
  const [lists, setLists] = useState<
    { id: string; name: string; list: CityList }[] | null
  >(null);
  const [numbers, setNumbers] = useState<Numbers | null>(null);
  useEffect(() => {
    if (!on || lists) return;
    void Promise.all(
      cities.map(async (c) => ({
        id: c.id,
        name: cityName(c.id),
        list: (await loadList(c)).list,
      })),
    ).then(setLists);
    void loadNumbers().then(setNumbers);
  }, [on]);
  return { lists, numbers };
}

export function Frame() {
  const store = useStoreActions();
  const s = useStore((state) => state);
  const [mapHandle, setMapHandle] = useState<CityMap | null>(null);
  const [darkPageNight, setDarkPageNight] = useState(false);
  const [message, setMessage] = useState<"outside" | "denied" | "looking" | null>(null);
  const mapBox = useRef<HTMLDivElement>(null);
  const sheetBox = useRef<HTMLElement>(null);
  const t = useMemo(() => speech(s.lang, s.city), [s.lang, s.city]);
  const info = cities.find((c) => c.id === s.city) as CityInfo;
  const { w, f } = t;
  const insets = useCovered(mapBox, sheetBox, s.sheet);
  const compare = useLists(s.page !== "map");
  const darkPage = useLazy(() => import("../dark/index.ts"), s.page === "after-dark");
  const howPage = useLazy(() => import("../how/index.ts"), s.page === "how");
  const sharePart = useLazy(() => import("../share/index.ts"), s.sheet === "share");

  useEffect(() => {
    document.documentElement.dataset.page = s.page;
    document.documentElement.lang = s.lang;
  }, [s.page, s.lang]);

  const paper = paperAt(s.page === "map" ? s.dark : darkPageNight ? 1 : 0);
  useEffect(() => {
    document.documentElement.style.cssText = paper;
  }, [paper]);

  const bounds = useMemo(() => (s.streets ? cityBounds(s.streets) : null), [s.streets]);
  const listed = useMemo(() => (s.network ? listedIndexes(s.network) : []), [s.network]);
  const need = needOf(s);
  const metresPerMinute = s.pace * 60;
  const age = s.list ? listAgeDays(s.list, s.date) : 0;
  const reachOpen = s.reach?.count.open ?? 0;
  const dates = useMemo(() => datesFrom(s.today), [s.today]);

  const goTo = async () => {
    if (!bounds) return;
    setMessage("looking");
    const found = await locate(bounds);
    if (found === "outside" || found === "denied") return setMessage(found);
    setMessage(null);
    store.chooseCorner(found);
  };

  if (s.page === "after-dark")
    return (
      <SpeechContext.Provider value={t}>
        <Back />
        {darkPage && (
          <darkPage.Dark
            cities={compare.lists}
            numbers={compare.numbers}
            date={s.today}
            onNight={setDarkPageNight}
          />
        )}
      </SpeechContext.Provider>
    );
  if (s.page === "how")
    return (
      <SpeechContext.Provider value={t}>
        <Back />
        {howPage && (
          <howPage.How
            lists={
              compare.lists &&
              compare.lists.map((c) => ({ id: c.id, name: c.name, info: c.list.list }))
            }
          />
        )}
      </SpeechContext.Provider>
    );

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
        <Find
          spots={s.streets?.spots ?? []}
          message={message}
          onPick={(spot) => store.chooseCorner({ x: spot.x, y: spot.y })}
          onLocate={goTo}
        />
      );
    if (sheet === "menu")
      return (
        <Menu
          lang={s.lang}
          onLang={store.setLang}
          onShare={() => store.openSheet("share")}
        />
      );
    if (sheet === "filters") return filtersBlock;
    if (sheet === "share")
      return (
        sharePart && (
          <sharePart.Share
            cityName={cityName(s.city)}
            link={location.href}
            picture={
              mapHandle && s.reach
                ? {
                    map: (width, height) =>
                      mapHandle.picture(
                        width,
                        height,
                        fitView(around(info.lon, info.lat, 6000), width, height, 24),
                      ),
                    city: cityName(s.city),
                    time: f.time(s.minute),
                    open: f.number(reachOpen),
                    listed: f.number(listed.length),
                    dark: s.dark,
                  }
                : null
            }
          />
        )
      );
    if (sheet === "toilet" && chosen && s.list)
      return (
        <ToiletCard
          toilet={chosen}
          list={s.list}
          moment={moment}
          near={near}
          pace={s.pace}
          joined={s.network!.joint[s.toilet!]! >= 0}
        />
      );
    if (sheet === "corner" && s.network)
      return (
        <Corner
          here={s.here}
          toilets={s.network.toilets}
          minutes={s.minutes}
          pace={s.pace}
          moment={moment}
          chosen={s.toilet}
          onChoose={store.chooseToilet}
        />
      );
    return null;
  })();

  const title =
    sheet === "find"
      ? w.find.title
      : sheet === "menu"
        ? w.app.menu
        : sheet === "share"
          ? w.share.title
          : sheet === "corner"
            ? w.corner.title
            : "";

  return (
    <SpeechContext.Provider value={t}>
      <div class="frame" data-sheet={sheet ?? ""} data-status={s.status}>
        <div class="column">
          <div class="head">
            <Sentence
              cities={cities.map((c) => ({ id: c.id, name: cityName(c.id) }))}
              city={s.city}
              minutes={s.minutes}
              minuteChoices={MINUTES}
              metresPerMinute={metresPerMinute}
              onCity={store.setCity}
              onMinutes={store.setMinutes}
              onFind={() => store.openSheet("find")}
              onMenu={() => store.openSheet("menu")}
            />
            <Legend />
          </div>
          <div class="figures">
            <Count
              reach={s.reach}
              listed={listed.length}
              date={s.date}
              minute={s.minute}
              minutes={s.minutes}
              age={age > STALE_DAYS ? { days: age, dead: age > DEAD_DAYS } : null}
            />
          </div>
          <div class="inline-filters">
            {filtersBlock}
            <button class="btn" type="button" onClick={() => store.openSheet("share")}>
              {w.share.title}
            </button>
          </div>
          <aside
            class="sheet"
            ref={sheetBox}
            hidden={!sheet}
            aria-label={title || undefined}
          >
            <div class="sheet-bar">
              <b>{title}</b>
              <button class="btn" type="button" onClick={store.closeSheet}>
                {sheet === "toilet" && s.corner ? w.app.back : w.app.close}
              </button>
            </div>
            <div class="sheet-body">{content}</div>
          </aside>
        </div>
        <div class="map" ref={mapBox}>
          <MapView
            coarse={s.coarse}
            streets={s.streets}
            network={s.network}
            reach={s.reach}
            need={need}
            dark={s.dark}
            corner={s.corner}
            toilet={s.toilet}
            path={s.path}
            insets={insets}
            centre={{ lat: info.lat, lon: info.lon }}
            credit={s.list?.list ?? null}
            onTap={(tap) =>
              tap.toilet !== null
                ? store.chooseToilet(tap.toilet)
                : store.chooseCorner(tap)
            }
            onLocate={goTo}
            onMap={setMapHandle}
          />
          {s.status === "loading" && <Load status="loading" city={cityName(s.city)} />}
          {s.status === "failed" && (
            <Load
              status="failed"
              city={cityName(s.city)}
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
  const { w } = useSpeech();
  return (
    <a class="back" href="/">
      {w.app.wordmark}
    </a>
  );
}
