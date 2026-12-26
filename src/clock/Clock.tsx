import { useEffect, useRef, useState } from "preact/hooks";
import { useSpeech } from "../words/context.ts";
import { dateLabel } from "../words/index.ts";
import type { ClockProps } from "./props.ts";
import { Skyline } from "./Skyline.tsx";
import { summarise } from "./summary.ts";
import "./clock.css";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Plays the day from midnight, one quarter hour at a time, and stops at the end or when touched. */
function usePlay(onMinute: (minute: number) => void) {
  const [playing, setPlaying] = useState(false);
  const minute = useRef(0);
  useEffect(() => {
    if (!playing) return;
    const slow = reduced();
    const step = slow ? 60 : 15;
    const timer = setInterval(
      () => {
        minute.current += step;
        if (minute.current > 1425) return setPlaying(false);
        onMinute(minute.current);
      },
      slow ? 500 : 70,
    );
    return () => clearInterval(timer);
  }, [playing]);
  return {
    playing,
    toggle() {
      if (!playing) {
        minute.current = 0;
        onMinute(0);
      }
      setPlaying(!playing);
    },
    stop: () => setPlaying(false),
  };
}

export function Clock(p: ClockProps) {
  const { w, f } = useSpeech();
  const play = usePlay(p.onMinute);
  const open = p.reach?.count.open ?? 0;
  const share =
    p.reach && p.reach.metres.all > 0
      ? Math.round((p.reach.metres.open / p.reach.metres.all) * 100)
      : 0;
  const summary = p.day ? summarise(p.day) : null;
  const sentence = (() => {
    if (!summary) return "";
    const c = w.clock;
    if (summary.kind === "none") return c.nothingAtAll;
    if (summary.kind === "flat") return c.flat;
    if (summary.kind === "steady") return c.steady(f.time(summary.until));
    return `${c.peak(f.time(summary.peak))} ${c.shut(f.time(summary.at), c.shares[summary.share])}`;
  })();

  return (
    <section class="clock" aria-label={w.clock.slider}>
      <p class="count" aria-live="polite">
        <b class="figure">{f.number(open)}</b>
        <span>
          {w.clock.countRest(f, p.listed, f.time(p.minute), p.date)}
          {". "}
          <b>{w.clock.share(share, p.minutes)}</b>
        </span>
      </p>
      {p.age && (
        <p class="age mute">
          {p.age.dead ? w.clock.dead(p.age.days) : w.clock.age(p.age.days)}
        </p>
      )}
      <Skyline
        day={p.day}
        minute={p.minute}
        dark={p.dark}
        sun={p.sun}
        cornerDay={p.cornerDay}
        onMinute={p.onMinute}
        onTouch={play.stop}
      />
      <p class="summary mute">{sentence}</p>
      <div class="row">
        <button class="btn" type="button" onClick={() => play.toggle()}>
          {play.playing ? w.clock.stop : w.clock.play}
        </button>
        <button
          class="btn"
          type="button"
          aria-pressed={p.follow}
          onClick={() => {
            play.stop();
            p.onNow();
          }}
        >
          {w.clock.now}
        </button>
        <span class="pick plain">
          {p.date === p.dates[0]
            ? w.clock.today
            : p.date === p.dates[1]
              ? w.clock.tomorrow
              : dateLabel(p.date)}
          <select
            aria-label={w.clock.day}
            value={p.date}
            onChange={(e) => p.onDate(e.currentTarget.value)}
          >
            {p.dates.map((d, i) => (
              <option value={d} key={d}>
                {i === 0
                  ? `${w.clock.today}, ${dateLabel(d)}`
                  : i === 1
                    ? `${w.clock.tomorrow}, ${dateLabel(d)}`
                    : dateLabel(d)}
              </option>
            ))}
          </select>
        </span>
        <button class="btn filters-button" type="button" onClick={p.onFilters}>
          {w.clock.filters}
        </button>
      </div>
    </section>
  );
}
