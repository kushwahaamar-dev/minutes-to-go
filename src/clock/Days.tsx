import { useEffect, useRef } from "preact/hooks";
import { dayNumber, holidayOn } from "../hours/index.ts";
import { useSpeech } from "../words/context.ts";
import { dateLabel, dayLabel } from "../words/index.ts";

interface DaysProps {
  city: string;
  dates: string[];
  date: string;
  onPick(date: string, minute: number | null): void;
  onClose(): void;
}

/** Today, tomorrow and the two weeks after, as a list. A row can jump to a time of that day. */
export function Days(p: DaysProps) {
  const { w } = useSpeech();
  const box = useRef<HTMLElement>(null);

  useEffect(() => {
    box.current?.querySelector<HTMLElement>('[aria-current="date"]')?.focus();
    const outside = (e: Event) => {
      const target = e.target as Element;
      if (!box.current?.contains(target) && !target.closest("[data-days]")) p.onClose();
    };
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, []);

  return (
    <section
      class="days"
      ref={box}
      aria-label={w.clock.days}
      onKeyDown={(e) => {
        if (e.key === "Escape") p.onClose();
      }}
    >
      <div class="days-bar">
        <b>{w.clock.days}</b>
        <button class="btn" type="button" onClick={p.onClose}>
          {w.clock.closeDays}
        </button>
      </div>
      <ul>
        {p.dates.map((d, i) => {
          const name = i === 0 ? w.clock.today : i === 1 ? w.clock.tomorrow : null;
          const holiday = holidayOn(p.city, dayNumber(d));
          return (
            <li key={d}>
              <button
                class="day"
                type="button"
                aria-current={d === p.date ? "date" : undefined}
                onClick={() => p.onPick(d, null)}
              >
                <span>{name ? `${name}, ${dateLabel(d)}` : dateLabel(d)}</span>
                {holiday && <small>{holiday}</small>}
              </button>
              <span class="parts" role="group" aria-label={dayLabel(d)}>
                {w.clock.parts.map((part) => (
                  <button
                    class="btn"
                    type="button"
                    key={part.name}
                    aria-label={w.clock.partOf(part.name, dayLabel(d))}
                    onClick={() => p.onPick(d, part.minute)}
                  >
                    {part.name}
                  </button>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
