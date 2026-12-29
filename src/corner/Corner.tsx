import type { Toilet } from "../core/types.ts";
import { TOO_FAR } from "../core/walk.ts";
import { useSpeech } from "../words/context.ts";
import { Directions } from "./Directions.tsx";
import { answer, walkMinutes } from "./headline.ts";
import { kindLine } from "./kind.ts";
import { Named, Said } from "./Named.tsx";
import { say } from "./names.ts";
import type { CornerProps } from "./props.ts";
import { toiletTitle } from "./street.ts";
import "./corner.css";

export function Corner(p: CornerProps) {
  const { w, f } = useSpeech();
  const c = w.corner;
  const { here, asked, tongue } = p;
  if (!here || !asked) return <p class="working mute">{c.working}</p>;
  if (here.joint < 0) return <p class="working">{c.noStreet}</p>;

  const { minutes, pace, moment } = asked;
  const a = answer(here, minutes, pace, moment.minute);
  const named = (toilet: number) => toiletTitle(w, p.toilets[toilet]!);
  /** What the row says under the name: the kind (unless that already is the name) and the address. */
  const where = (t: Toilet) =>
    [t.from === "osm" ? c.onlyMapped : t.name ? kindLine(w.toilet, t) : null, t.where]
      .filter(Boolean)
      .join(", ");
  const nearest = a.nearest;
  const lines: string[] = [];
  if (!a.inTime) {
    if (a.late) lines.push(c.late(minutes));
    else if (nearest) lines.push(c.beyond(minutes));
  }
  if (nearest) {
    lines.push(
      nearest.until === null
        ? w.toilet.openAlways
        : w.toilet.openUntil(c.untilText(f, nearest.until, moment.date)),
    );
    if (a.leaveBy !== null) lines.push(c.leaveBy(c.untilText(f, a.leaveBy, moment.date)));
  }

  const lead = nearest
    ? say((name) => c.nearest(nearest.minutes, name!), [named(nearest.toilet)])
    : null;
  const without = here.without;
  const filterName = without && w.filters[without.filter];
  const asideFilter =
    without && filterName
      ? say(
          (name) =>
            c.withoutFilter(
              filterName,
              TOO_FAR,
              walkMinutes(without.metres, pace),
              name!,
            ),
          [named(without.toilet)],
        )
      : null;
  const guess =
    a.unsure && a.unsure.toilet !== without?.toilet
      ? say(
          (name) =>
            a.unsure!.silent
              ? c.nearerSilent(
                  a.unsure!.minutes,
                  w.filters.dropped[a.unsure!.silent],
                  name!,
                )
              : c.nearerUnsure(a.unsure!.minutes, name!),
          [named(a.unsure.toilet)],
        )
      : null;

  const whole = a.spans.length === 1 && a.spans[0]![0] === 0 && a.spans[0]![1] === 1440;
  const sameAsUntil =
    nearest !== null &&
    a.spans.length === 1 &&
    a.spans[0]![0] === 0 &&
    a.spans[0]![1] === nearest.until;
  const day =
    a.spans.length === 0 || whole || sameAsUntil
      ? null
      : c.day(minutes, a.spans.map(([from, to]) => c.span(f, from, to)).join(", "));

  const start =
    p.moved &&
    (p.moved.because === "steps"
      ? c.startsAwaySteps
      : p.moved.because === "island"
        ? c.startsAwayIsland
        : c.startsAway)(f.distance(p.moved.metres));

  return (
    <div class="corner">
      <div role="status">
        <p class="headline">
          {lead ? (
            <Said parts={lead} tongue={tongue} />
          ) : asideFilter ? (
            <Said parts={asideFilter} tongue={tongue} />
          ) : (
            c.nothingNear
          )}
        </p>
        {lines.length > 0 && <p class="nearest">{lines.join(" ")}</p>}
        {guess && (
          <p class="nearest">
            <Said parts={guess} tongue={tongue} />
          </p>
        )}
        {lead && asideFilter && (
          <p class="nearest">
            <Said parts={asideFilter} tongue={tongue} />
          </p>
        )}
      </div>
      {start && <p class="start mute">{start}</p>}
      {p.way && p.chosen !== null && (
        <Directions
          way={p.way}
          to={p.chosen === nearest?.toilet ? null : named(p.chosen)}
          tongue={tongue}
        />
      )}
      {day && <p class="day mute">{day}</p>}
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
                    <span class="name">
                      <Named
                        name={named(n.toilet)}
                        tongue={t.name ? tongue : undefined}
                      />
                    </span>
                    <span class="line">
                      <span>
                        {n.late
                          ? c.openLate(c.untilText(f, n.until!, moment.date))
                          : n.silent
                            ? c.silent(w.filters.dropped[n.silent])
                            : typeof s === "function"
                              ? s(
                                  n.until === null
                                    ? null
                                    : c.untilText(f, n.until, moment.date),
                                )
                              : s}
                      </span>
                      <span class="walk">
                        {c.walk(walkMinutes(n.metres, pace), f.distance(n.metres))}
                      </span>
                    </span>
                    {where(t) && <span class="where mute">{where(t)}</span>}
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
