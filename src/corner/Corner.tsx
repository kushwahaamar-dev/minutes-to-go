import { useSpeech } from "../words/context.ts";
import { answer, walkMinutes } from "./headline.ts";
import type { CornerProps } from "./props.ts";
import "./corner.css";

export function Corner(p: CornerProps) {
  const { w, f } = useSpeech();
  const c = w.corner;
  const { here, asked } = p;
  if (!here || !asked) return <p class="working mute">{c.working}</p>;
  if (here.joint < 0) return <p class="working">{c.noStreet}</p>;

  const { minutes, pace, moment } = asked;
  const a = answer(here, minutes, pace, moment.minute);
  const nearest = a.nearest ? p.toilets[a.nearest.toilet]!.name : null;
  const headline = a.open
    ? c.open(f, minutes, a.open.until)
    : a.late
      ? c.late(minutes)
      : c.none(minutes, f.time(moment.minute));
  const second = a.open
    ? a.open.leaveBy !== null
      ? c.leaveBy(c.untilText(f, a.open.leaveBy))
      : null
    : a.nearest && nearest
      ? c.nearest(a.nearest.minutes, nearest)
      : c.nothingNear;
  const whole = a.spans.length === 1 && a.spans[0]![0] === 0 && a.spans[0]![1] === 1440;
  const day =
    a.spans.length === 0
      ? c.dayNever(minutes)
      : c.day(
          minutes,
          whole ? c.dayAll : a.spans.map(([from, to]) => c.span(f, from, to)).join(", "),
        );

  return (
    <div class="corner">
      <div role="status">
        <p class="headline">{headline}</p>
        {second && <p class="nearest">{second}</p>}
      </div>
      <p class="day mute">{day}</p>
      {here.near.length > 0 && (
        <>
          <h3>{c.list}</h3>
          <ol class="near">
            {here.near.map((n) => {
              const t = p.toilets[n.toilet]!;
              const s = c.state[n.state];
              const chosen = p.chosen === n.toilet;
              return (
                <li key={n.toilet} data-state={n.state}>
                  <button
                    type="button"
                    class="near-row"
                    aria-current={chosen}
                    onClick={() => p.onChoose(n.toilet)}
                  >
                    <span class="name">{t.name}</span>
                    <span class="line">
                      <span>
                        {n.late
                          ? c.openLate(c.untilText(f, n.until!))
                          : typeof s === "function"
                            ? s(n.until === null ? null : c.untilText(f, n.until))
                            : s}
                      </span>
                      <span class="walk">
                        {c.walk(walkMinutes(n.metres, pace), f.distance(n.metres))}
                      </span>
                    </span>
                    {(t.where || t.from === "osm") && (
                      <span class="where mute">
                        {t.from === "osm" ? c.onlyMapped : w.toilet.kinds[t.kind]}
                        {t.where ? `, ${t.where}` : ""}
                      </span>
                    )}
                    {chosen && p.way && (
                      <span class="way">{p.way.steps ? c.wayWithSteps : c.way}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}

/** The name of a corner: its streets, or a plain "This corner". */
export function cornerTitle(
  title: string,
  at: (first: string, second: string | null) => string,
  streets: string[],
): string {
  return streets.length === 0 ? title : at(streets[0]!, streets[1] ?? null);
}
