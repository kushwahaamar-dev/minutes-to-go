import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { Skyline } from "../clock/Skyline.tsx";
import type { State } from "../core/types.ts";
import { Front, fitStreet, type FrontToilet } from "../front/index.ts";
import { state } from "../hours/index.ts";
import { accountAt, aroundTheClock, checkCounts, hoursWeCanRead } from "../know/facts.ts";
import { kindsSentence } from "../know/kinds.ts";
import { darkness, sunTimes, type Sun } from "../light/index.ts";
import { drawCompare, Share, type SharePicture } from "../share/index.ts";
import { useSpeech } from "../words/context.ts";
import { csvOf, figuresOf, jsonOf, shareWithinTen } from "./figures.ts";
import { changeShare, mostDifferent, orderByChange, profileOf } from "./order.ts";
import type { DarkProps } from "./props.ts";
import "./dark.css";
import { observeSize } from "../app/observe.ts";

const START = 14 * 60;
const END = 23 * 60;
/** Minutes of the clock for each second of the first run. */
const RATE = 60;
/** Between two houses on a line, under a ground line for the name and the figure, and between lines, in CSS pixels. */
const GAP = 20;
const LABEL = 46;
const BETWEEN = 22;
/** Below this width a screen has room for a few houses, not for all fourteen. */
const WIDE = 760;
const FEW = 4;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** From 14:00, after a second, to 23:00 once; then it belongs to the visitor. With reduced motion it stands at 23:00. */
function useClock(ready: boolean) {
  const [minute, setMinute] = useState(() => (reduced() ? END : START));
  const [run, setRun] = useState(() => (reduced() ? 0 : 1));
  useEffect(() => {
    if (!run || !ready) return;
    const begin = performance.now() + 1000;
    setMinute(START);
    let frame = 0;
    const tick = (now: number) => {
      const m = START + (Math.max(0, now - begin) / 1000) * RATE;
      if (m >= END) {
        setMinute(END);
        setRun(0);
        return;
      }
      setMinute(Math.floor(m));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, ready]);
  return {
    minute,
    running: run > 0,
    move(m: number) {
      setRun(0);
      setMinute(m);
    },
    play: () => setRun((r) => r + 1),
    stop: () => setRun(0),
  };
}

/** The width of the box, and the height of the screen from the top of the box down, kept up to date. */
function useRoom() {
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const measure = () => {
      const rect = box.current!.getBoundingClientRect();
      setRoom((r) => {
        const width = Math.floor(rect.width);
        const height = Math.floor(window.innerHeight - (rect.top + window.scrollY));
        return r.width === width && Math.abs(r.height - height) < 2
          ? r
          : { width, height };
      });
    };
    const observer = observeSize(measure);
    observer.observe(box.current!);
    observer.observe(document.documentElement);
    void document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, []);
  return [box, room] as const;
}

/** Goes to one of our own pages the way a click on a link does, so that the page does not load again. */
function follow(href: string) {
  const a = document.createElement("a");
  a.href = href;
  document.body.append(a);
  a.click();
  a.remove();
}

const average = (a: number, b: number) => Math.round((a + b) / 2);

export function Dark(p: DarkProps) {
  const { w, f } = useSpeech();
  const clock = useClock(!!p.cities && !!p.numbers);
  const [box, room] = useRoom();
  const day = p.numbers?.days.wednesday ?? "";

  const rows = useMemo(() => {
    const made = (p.cities ?? []).map((c) => {
      const listed = c.list.toilets.filter((t) => t.from === "list" && !t.urinalOnly);
      const front: FrontToilet[] = listed.map((t) => ({
        name: t.name,
        where: t.where,
        lon: t.lon,
        lat: t.lat,
      }));
      const profile = day
        ? profileOf(c.id, c.list, day)
        : {
            id: c.id,
            listed: listed.length,
            readable: 0,
            changed: 0,
            open14: 0,
            open23: 0,
          };
      return {
        ...c,
        listed,
        front,
        profile,
        known: (() => {
          const { could, readable } = hoursWeCanRead(c.list);
          return could ? readable / could : 0;
        })(),
      };
    });
    const order = orderByChange(made.map((c) => c.profile)).map((c) => c.id);
    return order.map((id) => made.find((c) => c.id === id)!);
  }, [p.cities, day]);
  const shown = useMemo(() => new Set(mostDifferent(rows.map((c) => c.profile))), [rows]);

  /** One sun for the page: the cities' own, averaged, so that the paper turns blue in the evening of the cities shown. */
  const sun: Sun = useMemo(() => {
    const suns = !day
      ? []
      : rows.map((c) => sunTimes({ city: c.id, lat: c.lat, lon: c.lon }, day));
    if (!suns.length) return { rise: 7 * 60, set: 17 * 60 };
    return {
      rise: average(
        Math.min(...suns.map((s) => s.rise)),
        Math.max(...suns.map((s) => s.rise)),
      ),
      set: average(
        Math.min(...suns.map((s) => s.set)),
        Math.max(...suns.map((s) => s.set)),
      ),
    };
  }, [rows, day]);
  const dark = Math.round(darkness(clock.minute, sun) * 48) / 48;
  useEffect(() => p.onDark(dark), [dark]);

  const states = useMemo(
    () =>
      day
        ? rows.map((c) =>
            c.listed.map((t) => state(t, { date: day, minute: clock.minute }, c.list)),
          )
        : rows.map(() => [] as State[]),
    [rows, day, clock.minute],
  );
  const opens = states.map((s) => s.filter((x) => x === "open").length);
  const hour = Math.floor(clock.minute / 60);
  const calm = reduced();
  const time = f.time(clock.minute);

  const dpr = window.devicePixelRatio || 1;
  const counts = rows.map((c) => c.front.length);
  const street = useMemo(
    () =>
      room.width
        ? fitStreet(
            counts,
            rows.map((c) =>
              Math.ceil(
                Math.max(
                  c.name.length * 9,
                  f.number(c.front.length).length * 2 * 8.2 + 40,
                ) * dpr,
              ),
            ),
            {
              width: Math.floor(room.width * dpr),
              gap: Math.round(GAP * dpr),
              label: Math.round(LABEL * dpr),
              between: Math.round(BETWEEN * dpr),
            },
            dpr,
            Math.max(0, room.height - 16) * dpr,
            room.width >= WIDE ? rows.length : Math.min(FEW, rows.length),
          )
        : null,
    [rows, room, dpr, f],
  );

  const files = useMemo(() => {
    if (!p.numbers) return null;
    const figures = figuresOf(
      p.numbers,
      Object.fromEntries(rows.map((c) => [c.id, c.name])),
    );
    return {
      csv: URL.createObjectURL(new Blob([csvOf(figures)], { type: "text/csv" })),
      json: URL.createObjectURL(
        new Blob([jsonOf(figures)], { type: "application/json" }),
      ),
    };
  }, [p.numbers, rows]);
  useEffect(
    () => () => {
      if (files) for (const url of Object.values(files)) URL.revokeObjectURL(url);
    },
    [files],
  );

  const inPicture = rows.map((c, i) => ({ c, i })).filter(({ c }) => shown.has(c.id));
  const picture: SharePicture | null = rows.length
    ? {
        name: "minutes-to-go-after-dark",
        title: w.dark.title,
        draw: (shape) =>
          drawCompare(
            {
              day: f.dayShort(day),
              time,
              dark,
              cities: inPicture.map(({ c, i }) => ({
                name: c.name,
                toilets: c.front,
                states: states[i]!,
                open: opens[i]!,
              })),
            },
            shape,
            w,
            f,
          ),
      }
    : null;

  const fullDay = day ? f.dayLong(day) : "";

  return (
    <article class="dark">
      <header class="top">
        <h1>{w.dark.title}</h1>
        <p class="lead">
          {p.cities && day ? w.dark.intro(f.count(rows.length)) : w.dark.loading}
        </p>
        <p class="lead">{w.dark.lists}</p>
      </header>

      <div class="band clock">
        <Skyline
          day={null}
          minute={clock.minute}
          dark={dark}
          sun={sun}
          cornerDay={null}
          change={null}
          valueText={f.time(clock.minute)}
          onMinute={clock.move}
          onTouch={clock.stop}
        />
      </div>
      <div class="play">
        <button
          class="btn"
          type="button"
          onClick={clock.running ? clock.stop : clock.play}
        >
          {clock.running ? w.dark.stop : w.dark.play}
        </button>
        <p class="key fact">
          <span class="lead">
            {day && `${w.dark.when(fullDay)} `}
            {w.dark.key.lead}
          </span>
          {(["open", "unsure", "shut"] as const).map((kind) => (
            <span class="item" key={kind}>
              <i class={`glyph ${kind}`} aria-hidden="true" />
              {w.dark.key[kind]}
            </span>
          ))}
        </p>
      </div>
      {calm && <p class="still">{w.dark.still}</p>}

      <div
        class="street"
        ref={box}
        style={{ height: `${(street?.height ?? 0) / dpr}px` }}
      >
        {street?.lines.map((l) => (
          <div
            key={l.ground}
            class="ground"
            aria-hidden="true"
            style={{ top: `${l.ground / dpr}px` }}
          />
        ))}
        <ul class="houses">
          {street?.houses.map((h) => {
            const c = rows[h.index]!;
            const line = street.lines[h.line]!;
            return (
              <li
                key={c.id}
                class="house"
                style={{
                  left: `${h.x / dpr}px`,
                  top: `${line.top / dpr}px`,
                  width: `${h.slot / dpr}px`,
                  height: `${(line.ground - line.top) / dpr}px`,
                }}
              >
                <div
                  class="block"
                  style={{
                    marginTop: `${(h.top - line.top) / dpr}px`,
                    height: `${h.height / dpr}px`,
                  }}
                >
                  <Front
                    toilets={c.front}
                    states={states[h.index]!}
                    dark={dark}
                    size={street.size}
                    cols={h.cols}
                    label={w.front.label(f, opens[h.index]!, c.front.length, time)}
                    onPick={(t) => {
                      follow(p.addressOf(c.id, c.front[t]!, clock.minute));
                    }}
                  />
                </div>
                <h2>{c.name}</h2>
                <p class="tally fact">{w.dark.of(f, opens[h.index]!, c.front.length)}</p>
              </li>
            );
          })}
        </ul>
      </div>
      <p class="mute hint">{w.front.hint}</p>

      <ul class="notes">
        {rows.map((c) => {
          const share = p.numbers ? shareWithinTen(p.numbers, c.id, hour) : undefined;
          const night = w.dark.nights[c.id];
          const kinds = kindsSentence(
            f,
            w,
            c.listed.filter((_, j) => states[rows.indexOf(c)]![j] === "open"),
            false,
          );
          return (
            <li key={c.id}>
              <h3>{c.name}</h3>
              {share !== undefined && (
                <p>{w.dark.streets(f.percent(share), f.time(hour * 60))}</p>
              )}
              {kinds && <p class="night">{kinds}</p>}
              {night && (
                <p class="night">
                  {night}
                  {checkCounts(c.list).checked > 0 &&
                    ` ${w.dark.checked(f, checkCounts(c.list))}`}
                  {c.id === "paris" && ` ${w.dark.around(f, aroundTheClock(c.list))}`}
                  {c.id === "newyork" &&
                    ` ${w.know.city.account(f, accountAt(c.list, day, END), f.time(END))}`}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <p class="off">{w.dark.off}</p>

      {p.cities && p.numbers && (
        <>
          <section class="share-block">
            <h2>{w.dark.picture}</h2>
            <Share picture={picture} link={p.link} />
            {rows.length > shown.size && (
              <p class="mute rule">
                {w.dark.pictureRule(f.count(shown.size), f.count(rows.length))}
              </p>
            )}
          </section>
          <section class="table-block">
            <h2>{w.dark.table.title}</h2>
            <p class="mute fact">{w.dark.table.caption(fullDay, time)}</p>
            <div class="scroll">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{w.dark.table.city}</th>
                    <th scope="col">{w.dark.table.listed}</th>
                    <th scope="col">{w.dark.table.known}</th>
                    <th scope="col">{w.dark.table.open}</th>
                    <th scope="col">{w.dark.table.change}</th>
                    <th scope="col">{w.dark.table.streets}</th>
                  </tr>
                </thead>
                <tbody class="fact">
                  {rows.map((c, i) => {
                    const share = shareWithinTen(p.numbers!, c.id, hour);
                    return (
                      <tr key={c.id}>
                        <th scope="row">{c.name}</th>
                        <td>{f.number(c.front.length)}</td>
                        <td>{f.percent(c.known)}</td>
                        <td>{f.number(opens[i]!)}</td>
                        <td>
                          {w.dark.table.changed(
                            f.number(c.profile.changed),
                            f.number(c.profile.readable),
                            f.percent(changeShare(c.profile)),
                          )}
                        </td>
                        <td>{share === undefined ? "" : f.percent(share)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
          <section class="text-block">
            <h2>{w.dark.how.title}</h2>
            <p>{w.dark.how.counted(fullDay)}</p>
            <p>{w.dark.how.sentences}</p>
            <h2>{w.dark.ranking.title}</h2>
            <p>{w.dark.ranking.text}</p>
          </section>
          {files && (
            <section class="text-block">
              <h2>{w.dark.files.title}</h2>
              <p>{w.dark.files.text}</p>
              <p class="links fact">
                <a href={files.csv} download="minutes-to-go-after-dark.csv">
                  {w.dark.files.csv}
                </a>
                <a href={files.json} download="minutes-to-go-after-dark.json">
                  {w.dark.files.json}
                </a>
                <a href="/numbers.json">{w.dark.files.full}</a>
              </p>
            </section>
          )}
        </>
      )}
    </article>
  );
}
