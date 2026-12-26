import { useEffect, useMemo, useState } from "preact/hooks";
import { state } from "../hours/index.ts";
import { Front } from "../front/index.ts";
import { useSpeech } from "../words/context.ts";
import { capital, dateLabel } from "../words/index.ts";
import type { DarkProps } from "./props.ts";
import "./dark.css";

const START = 14 * 60;
const END = 23 * 60;

/** From 14:00, after a second, to 23:00 once. With reduced motion it stands at 23:00. */
function useClock(): [number, (minute: number) => void, () => void] {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [minute, setMinute] = useState(reduced ? END : START);
  const [run, setRun] = useState(reduced ? 0 : 1);
  useEffect(() => {
    if (!run) return;
    setMinute(START);
    let timer: ReturnType<typeof setInterval> | undefined;
    const wait = setTimeout(() => {
      timer = setInterval(() => {
        setMinute((m) => {
          if (m >= END) clearInterval(timer);
          return Math.min(END, m + 5);
        });
      }, 40);
    }, 1000);
    return () => {
      clearTimeout(wait);
      clearInterval(timer);
    };
  }, [run]);
  return [
    minute,
    (m) => {
      setRun(0);
      setMinute(m);
    },
    () => setRun((r) => r + 1),
  ];
}

export function Dark(p: DarkProps) {
  const { w, f } = useSpeech();
  const [minute, move, play] = useClock();
  const night = minute >= 17 * 60 + 30;
  const rows = useMemo(
    () =>
      (p.cities ?? []).map((c) => {
        const listed = c.list.toilets.filter((t) => t.from === "list" && !t.urinalOnly);
        return { ...c, listed };
      }),
    [p.cities],
  );
  useEffect(() => p.onNight(night), [night]);
  const hour = Math.floor(minute / 60);
  const clock = f.time(minute);

  return (
    <article class="dark" data-night={night ? "1" : "0"}>
      <h1>{w.dark.title}</h1>
      <p class="intro">{w.dark.intro}</p>
      <div class="controls">
        <label>
          <span class="visually-hidden">{w.dark.clock}</span>
          <input
            type="range"
            min={0}
            max={1425}
            step={15}
            value={minute}
            aria-valuetext={clock}
            onInput={(e) => move(Number(e.currentTarget.value))}
          />
        </label>
        <b class="time">{clock}</b>
        <button class="btn" type="button" onClick={play}>
          {w.dark.play}
        </button>
      </div>
      {!p.cities && <p class="mute">{w.dark.loading}</p>}
      <div class="cities">
        {rows.map((c) => {
          const states = c.listed.map((t) => state(t, { date: p.date, minute }, c.list));
          const open = states.filter((s) => s === "open").length;
          const share =
            p.numbers?.cities[c.id]?.days.wednesday?.[hour]?.all.within["10"]?.open;
          return (
            <section key={c.id} class="city">
              <h2>{c.name}</h2>
              <p class="figures">
                <b>{capital(w.dark.of(f, open, c.listed.length))}</b>
              </p>
              <div class="house">
                <Front
                  states={states}
                  dark={night ? 1 : 0}
                  label={w.front.label(f, open, c.listed.length, clock)}
                />
              </div>
              {share !== undefined && (
                <p class="mute">{w.dark.streets(Math.round(share * 100))}</p>
              )}
              <p class="mute">{w.dark.night(c.name, open, clock, f)}</p>
            </section>
          );
        })}
      </div>
      {p.cities && (
        <>
          <h2>{w.dark.table}</h2>
          <p class="mute">
            {dateLabel(p.date)}, {clock}
          </p>
          <table>
            <thead>
              <tr>
                <th>{w.dark.columns.city}</th>
                <th>{w.dark.columns.listed}</th>
                <th>{w.dark.columns.open}</th>
                <th>{w.dark.columns.streets}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const open = c.listed.filter(
                  (t) => state(t, { date: p.date, minute }, c.list) === "open",
                ).length;
                const share =
                  p.numbers?.cities[c.id]?.days.wednesday?.[hour]?.all.within["10"]?.open;
                return (
                  <tr key={c.id}>
                    <th>{c.name}</th>
                    <td>{f.number(c.listed.length)}</td>
                    <td>{f.number(open)}</td>
                    <td>{share === undefined ? "" : `${Math.round(share * 100)}%`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p>
            <a href="/numbers.json">{w.dark.file}</a>
          </p>
        </>
      )}
    </article>
  );
}
