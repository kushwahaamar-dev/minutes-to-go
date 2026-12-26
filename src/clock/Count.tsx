import { useEffect, useState } from "preact/hooks";
import { useSpeech } from "../words/context.ts";
import type { CountProps } from "./props.ts";
import "./clock.css";

/** The figure of the moment: the engine's answer, or the day's own figure while it is on its way. */
export function openAt(p: Pick<CountProps, "reach" | "day" | "date" | "minute">) {
  const { reach, day } = p;
  const answered =
    reach && reach.moment.date === p.date && reach.moment.minute === p.minute;
  if (answered || !day || day.date !== p.date || p.minute % 15 !== 0)
    return reach?.count.open ?? 0;
  return day.open[p.minute / 15]!;
}

/** Text that settles for a moment before it is handed on, so that a drag is not read out. Nothing is said until there is a true text. */
function useSettled(text: string | null, ms = 500) {
  const [settled, setSettled] = useState("");
  useEffect(() => {
    if (text === null) return;
    const timer = setTimeout(() => setSettled(text), ms);
    return () => clearTimeout(timer);
  }, [text]);
  return settled;
}

/** How many are listed as open at the chosen moment, and what that means for the streets. */
export function Count(p: CountProps) {
  const { w, f } = useSpeech();
  const open = openAt(p);
  const { metres } = p.reach ?? {};
  // A language that has no word before the share starts its sentence with it.
  const startsSentence = w.clock.shareFrom === "";
  const share = f.percent(
    metres && metres.all > 0 ? metres.open / metres.all : 0,
    startsSentence,
  );
  const time = f.time(p.minute);
  const answered =
    p.reach !== null &&
    p.reach.moment.date === p.date &&
    p.reach.moment.minute === p.minute;
  const spoken = useSettled(
    answered
      ? `${f.number(open)} ${w.clock.countRest(f, open, p.listed)} ${w.clock.atTime(time)}. ${[w.clock.shareFrom, share, w.clock.shareRest(p.minutes)].filter(Boolean).join(" ")}`
      : null,
  );
  // The widest form it can take: the hour moves and the text beside the figure never needs more room than this.
  const text = (n: number, at: string, percent: string) => (
    <>
      <span class="what">
        {w.clock.countRest(f, n, p.listed)} <b>{w.clock.atTime(at)}</b>.
      </span>{" "}
      <span class="how-much">
        {w.clock.shareFrom && `${w.clock.shareFrom} `}
        <b class="reach">{percent}</b> {w.clock.shareRest(p.minutes)}
      </span>
    </>
  );
  return (
    <div class="count">
      <p>
        {p.onShowOpen && open > 0 ? (
          <button
            class="figure"
            type="button"
            style={{ minWidth: `${f.number(p.listed).length}ch` }}
            aria-label={w.clock.showOpen(f, open)}
            onClick={p.onShowOpen}
          >
            {f.number(open)}
          </button>
        ) : (
          <b
            class="figure"
            aria-hidden="true"
            style={{ minWidth: `${f.number(p.listed).length}ch` }}
          >
            {f.number(open)}
          </b>
        )}
        <span class="words" aria-hidden="true">
          <span class="live">{text(open, time, share)}</span>
          <span class="ghost" aria-hidden="true">
            {text(p.listed, f.time(22 * 60 + 45), f.percent(0.005, startsSentence))}
          </span>
        </span>
      </p>
      <p class="visually-hidden" aria-live="polite">
        {spoken}
      </p>
      {p.age && (
        <p class="age mute">
          {p.age.dead ? w.clock.dead(p.age.days) : w.clock.age(p.age.days)}
        </p>
      )}
    </div>
  );
}
