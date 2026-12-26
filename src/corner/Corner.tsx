import { useSpeech } from "../words/context.ts";
import type { Format } from "../words/index.ts";
import { runs } from "./hours.ts";
import type { CornerProps } from "./props.ts";
import "./corner.css";

export const walkMinutes = (metres: number, pace: number) =>
  Math.max(1, Math.round(metres / (pace * 60)));

/** "until 22:00", "until tomorrow 02:00". */
export const untilText = (f: Format, tomorrow: string, until: number) =>
  until >= 1440 ? `${tomorrow} ${f.time(until)}` : f.time(until);

export function Corner(p: CornerProps) {
  const { w, f } = useSpeech();
  const c = w.corner;
  const here = p.here;
  if (!here) return null;

  const spans = runs(here.day, 2);
  const headline = spans.length
    ? c.here(
        p.minutes,
        spans.length === 1 && spans[0]![0] === 0 && spans[0]![1] === 1440
          ? c.hereAllDay
          : spans.map(([a, b]) => c.span(f.time(a), f.time(b))).join(", "),
      )
    : c.hereNever(p.minutes);

  const nearestOpen = here.near.find((n) => n.state === "open");
  const time = f.time(p.moment.minute);
  const far = nearestOpen && walkMinutes(nearestOpen.metres, p.pace) > p.minutes;
  const now = !nearestOpen
    ? c.nothingNear(time)
    : far
      ? `${c.none(p.minutes, time)} ${c.nearest(walkMinutes(nearestOpen.metres, p.pace), p.toilets[nearestOpen.toilet]!.name)}`
      : null;

  return (
    <div class="corner">
      <p class="headline">{headline}</p>
      {now && <p class="now">{now}</p>}
      <h3>{c.list}</h3>
      <ol class="near">
        {here.near.map((n) => {
          const t = p.toilets[n.toilet]!;
          const s = c.state[n.state];
          return (
            <li key={n.toilet}>
              <button
                type="button"
                class="near-row"
                aria-current={p.chosen === n.toilet}
                onClick={() => p.onChoose(n.toilet)}
              >
                <span class="name">{t.name}</span>
                <span class="mute">
                  {typeof s === "function"
                    ? s(n.until === null ? null : untilText(f, c.nextDay, n.until))
                    : s}
                  {". "}
                  {c.walk(walkMinutes(n.metres, p.pace), f.distance(n.metres))}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
