import { useEffect, useRef } from "preact/hooks";
import { dayNumber, holidayOn } from "../hours/index.ts";
import { useSpeech } from "../words/context.ts";
import { dateLabel, dayLabel, dayParts } from "../words/index.ts";

interface DaysProps {
  city: string;
  dates: string[];
  date: string;
  onPick(date: string): void;
  onClose(): void;
}

const ROW = 7;

/** Today and the two weeks after, as two rows of seven. One press sets the day and keeps the hour. */
export function Days(p: DaysProps) {
  const { w } = useSpeech();
  const box = useRef<HTMLElement>(null);
  const holidays = p.dates.map((d) => holidayOn(p.city, dayNumber(d)));
  const named = p.dates.flatMap((d, i) =>
    holidays[i] ? [w.clock.holidayOn(dateLabel(d), holidays[i]!)] : [],
  );

  useEffect(() => {
    box.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const outside = (e: Event) => {
      const target = e.target as Element;
      if (!box.current?.contains(target) && !target.closest("[data-days]")) p.onClose();
    };
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, []);

  const move = (from: number, by: number) => {
    const next = Math.min(p.dates.length - 1, Math.max(0, from + by));
    box.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
    p.onPick(p.dates[next]!);
  };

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
      <div class="calendar" role="radiogroup" aria-label={w.clock.days}>
        {p.dates.map((d, i) => {
          const parts = dayParts(d);
          const chosen = d === p.date;
          return (
            <button
              key={d}
              class="square"
              type="button"
              role="radio"
              aria-checked={chosen}
              aria-label={w.clock.square(dayLabel(d), holidays[i] ?? null)}
              data-holiday={holidays[i] ? "" : undefined}
              tabIndex={chosen ? 0 : -1}
              onClick={() => {
                p.onPick(d);
                p.onClose();
              }}
              onKeyDown={(e) => {
                const by =
                  e.key === "ArrowRight"
                    ? 1
                    : e.key === "ArrowLeft"
                      ? -1
                      : e.key === "ArrowDown"
                        ? ROW
                        : e.key === "ArrowUp"
                          ? -ROW
                          : 0;
                if (!by) return;
                e.preventDefault();
                move(i, by);
              }}
            >
              <small>{parts.weekday}</small>
              <b>{parts.number}</b>
            </button>
          );
        })}
      </div>
      <p class="holidays mute" aria-live="polite">
        {named.join(" ")}
      </p>
    </section>
  );
}
