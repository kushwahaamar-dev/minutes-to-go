import { useEffect, useState } from "preact/hooks";
import { useSpeech } from "../words/context.ts";
import { dateLabel } from "../words/index.ts";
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

/** Text that settles for a moment before it is handed on, so that a drag is not read out. */
function useSettled(text: string, ms = 700) {
  const [settled, setSettled] = useState(text);
  useEffect(() => {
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
  const share =
    metres && metres.all > 0 ? Math.round((metres.open / metres.all) * 100) : 0;
  const time = f.time(p.minute);
  const twelve = /m$/.test(time);
  const spoken = useSettled(
    `${f.number(open)} ${w.clock.countRest(f, open, p.listed)} ${time}, ${dateLabel(p.date)}. ${share}% ${w.clock.shareRest(p.minutes)}`,
  );
  return (
    <div class="count">
      <p aria-hidden="true">
        <b class="figure" style={{ minWidth: `${f.number(p.listed).length}ch` }}>
          {f.number(open)}
        </b>
        <span>
          {w.clock.countRest(f, open, p.listed)}{" "}
          <b class="time" style={twelve ? { minWidth: "7.5ch" } : undefined}>
            {time}
          </b>
          {`, ${dateLabel(p.date)}. `}
          <b class="share">{share}%</b> {w.clock.shareRest(p.minutes)}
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
