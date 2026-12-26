import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { now as cityNow } from "../hours/index.ts";
import { useSpeech } from "../words/context.ts";
import { dateLabel } from "../words/index.ts";
import { changeOn } from "./changes.ts";
import { openAt } from "./Count.tsx";
import { Days } from "./Days.tsx";
import type { ClockProps } from "./props.ts";
import { daySentence } from "./sentence.ts";
import { Skyline } from "./Skyline.tsx";
import { usePlay } from "./usePlay.ts";
import "./clock.css";

/** The city's present time when it is not the visitor's own, so that "Now" says what it means. */
function useThereNow(city: string) {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 15_000);
    return () => clearInterval(timer);
  }, []);
  const there = cityNow(city);
  const here = new Date();
  const own = here.getHours() * 60 + here.getMinutes();
  const date = `${here.getFullYear()}-${String(here.getMonth() + 1).padStart(2, "0")}-${String(here.getDate()).padStart(2, "0")}`;
  return there.minute === own && there.date === date ? null : there.minute;
}

export function Clock(p: ClockProps) {
  const { w, f } = useSpeech();
  const [choosing, setChoosing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const change = useMemo(() => changeOn(p.city, p.date), [p.city, p.date]);
  const play = usePlay(
    { day: p.day, minute: p.minute, change, onMinute: p.onMinute },
    p.date,
    p.city,
  );
  const there = useThereNow(p.city);
  const open = openAt(p);
  const sentence = p.day ? daySentence(w.clock, f, p.day, change) : "";
  const label =
    p.date === p.dates[0]
      ? w.clock.today
      : p.date === p.dates[1]
        ? w.clock.tomorrow
        : dateLabel(p.date);

  return (
    <section class="clock" aria-label={w.clock.slider}>
      <Skyline
        day={p.day}
        minute={p.minute}
        dark={p.dark}
        sun={p.sun}
        cornerDay={p.cornerDay}
        change={change}
        valueText={w.clock.sliderValue(f, f.time(p.minute), open, p.listed)}
        onMinute={p.onMinute}
        onTouch={play.stop}
      />
      <div class="said">
        <p class="summary mute">{sentence}</p>
        {there !== null && (
          <p class="there mute">{w.clock.nowThere(p.cityName, f.time(there))}</p>
        )}
      </div>
      <div class="row">
        <button class="btn" type="button" data-play onClick={play.toggle}>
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
        <button
          class="btn choose"
          type="button"
          ref={trigger}
          data-days
          aria-expanded={choosing}
          aria-label={`${w.clock.day}: ${label}`}
          onClick={() => setChoosing(!choosing)}
        >
          {label}
        </button>
        <button class="btn filters-button" type="button" onClick={p.onFilters}>
          {w.clock.filters}
        </button>
        {choosing && (
          <Days
            city={p.city}
            dates={p.dates}
            date={p.date}
            onClose={() => {
              setChoosing(false);
              trigger.current?.focus();
            }}
            onPick={(date, minute) => {
              play.stop();
              setChoosing(false);
              p.onDate(date);
              if (minute !== null) p.onMinute(minute);
            }}
          />
        )}
      </div>
    </section>
  );
}
