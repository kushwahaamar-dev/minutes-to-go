import { nextChange, nextOpening, state } from "../hours/index.ts";
import { dayNumber, weekday } from "../hours/dates.ts";
import { useSpeech } from "../words/context.ts";
import { walkMinutes } from "./headline.ts";
import { dayRuns, seasonOn } from "./hours.ts";
import { kindLine } from "./kind.ts";
import { mapAppFor } from "./mapApp.ts";
import { osmHours } from "./osm.ts";
import type { ToiletProps } from "./props.ts";
import "./corner.css";

export function ToiletCard(p: ToiletProps) {
  const { w, f } = useSpeech();
  const t = w.toilet;
  const toilet = p.toilet;
  const now = state(toilet, p.moment, p.list);
  const change = nextChange(toilet, p.moment, p.list);
  const opens = nextOpening(toilet, p.moment, p.list);
  const date = p.moment.date;

  const verdict = (v: boolean | null) => (v === null ? t.unknown : v ? t.yes : t.no);
  const line =
    toilet.from === "osm"
      ? t.onlyMapped
      : now === "open"
        ? change === null
          ? t.openAlways
          : p.near?.late
            ? t.openLate(w.corner.untilText(f, change, date))
            : t.openUntil(w.corner.untilText(f, change, date))
        : now === "shut"
          ? opens === null
            ? t.shut
            : t.shutUntil(w.corner.untilText(f, opens, date))
          : now === "out"
            ? t.out
            : t.unsure;

  const price =
    toilet.price ?? (toilet.free === null ? t.unknown : toilet.free ? t.free : t.notFree);
  const app = mapAppFor(
    toilet.lat,
    toilet.lon,
    toilet.name,
    navigator.userAgent,
    navigator.maxTouchPoints,
  );
  const l = p.list.list;
  const check = toilet.check;
  const osm = osmHours(toilet, p.osm, p.moment.date);
  const season = seasonOn(toilet.hours, p.moment.date);
  const today = weekday(dayNumber(p.moment.date));

  return (
    <div class="toilet">
      <p class="headline">{line}</p>
      <p class="where mute">
        {kindLine(t, toilet)}
        {toilet.where ? `, ${toilet.where}` : ""}
      </p>
      {t.kindNote[toilet.kind] && <p class="mute">{t.kindNote[toilet.kind]}</p>}
      <p class="take">
        <a class="btn" href={app.href} rel="noreferrer">
          {t.takeMe.label}
        </a>
        <span class="mute">{t.takeMe.says[app.app]}</span>
      </p>
      {toilet.urinalOnly && <p>{t.urinal}</p>}
      {!p.joined && <p>{t.unjoined}</p>}
      {toilet.note && <p>{toilet.note}</p>}

      <dl class="facts">
        {p.near && (
          <>
            <dt>{t.facts.walk}</dt>
            <dd>
              {t.walk(walkMinutes(p.near.metres, p.pace), f.distance(p.near.metres))}
            </dd>
          </>
        )}
        <dt>{t.facts.price}</dt>
        <dd>{price}</dd>
        <dt>{t.facts.stepFree}</dt>
        <dd>
          {toilet.stepFree === null
            ? t.unknown
            : toilet.stepFree
              ? t.listSays.yes
              : t.listSays.no}
        </dd>
        <dt>{t.facts.baby}</dt>
        <dd>{verdict(toilet.baby)}</dd>
        <dt>{t.facts.who}</dt>
        <dd>
          {toilet.accessSaid || toilet.access !== "public"
            ? t.access[toilet.access]
            : t.accessUnsaid}
        </dd>
      </dl>
      {toilet.from === "list" && <p class="mute">{t.noList}</p>}

      <section>
        <h3>{t.hours.title}</h3>
        {toilet.hours.raw && (
          <p>
            <span class="mute">{t.hours.cityWords}:</span> {toilet.hours.raw}
          </p>
        )}
        {toilet.hours.read === "none" && !toilet.hours.raw && <p>{t.hours.none}</p>}
        {toilet.hours.read === "unread" && <p>{t.hours.unread}</p>}
        {toilet.hours.read === "read" && (
          <>
            <p class="mute">{t.hours.ourReading}</p>
            {toilet.hours.seasons.map((s) => (
              <div key={`${s.from}${s.to}`} class="season">
                {s.from && s.to && <h4>{t.hours.season(f, s.from, s.to)}</h4>}
                <table class="fact">
                  <tbody>
                    {dayRuns(s.week).map((r) => (
                      <tr
                        key={r.from}
                        aria-current={s === season && today >= r.from && today <= r.to}
                      >
                        <th scope="row">{t.hours.days(f, r.from, r.to)}</th>
                        <td>
                          {r.hours.length > 0
                            ? r.hours.map(([a, b]) => t.hours.span(f, a, b)).join(", ")
                            : s.outside === "shut"
                              ? t.hours.shut
                              : t.hours.unclear}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p class="mute">
                  {s.outside === "shut" ? t.hours.outsideShut : t.hours.outsideUnsure}
                </p>
              </div>
            ))}
            {!season && <p>{t.hours.noSeason}</p>}
            <p class="mute">{t.hours.holidays[toilet.hours.holidays ?? "none"]}</p>
          </>
        )}
      </section>

      {toilet.from === "list" && (
        <section>
          <h3>{t.sourceTitle}</h3>
          <p>{t.from(f, l.title, l.owner, l.fetched)}</p>
          {toilet.touched && <p>{t.touched(f, toilet.touched)}</p>}
          {toilet.link && (
            <p>
              <a href={toilet.link} rel="noreferrer">
                {t.listPage}
              </a>
            </p>
          )}
        </section>
      )}

      {check && (
        <section>
          <h3>{t.second.title}</h3>
          <p>
            {t.second.checked(f, check.date)} {t.second.verdicts[check.verdict]}.{" "}
            {t.second.note(check.words)}
          </p>
          {/^https?:/.test(check.source) && (
            <p>
              <a href={check.source} rel="noreferrer">
                {check.source}
              </a>
            </p>
          )}
        </section>
      )}

      {osm && (
        <section>
          <h3>{t.osm.title}</h3>
          <p>
            {osm.differs === null
              ? t.osm.unread(osm.raw)
              : osm.differs
                ? t.osm.differs(osm.raw)
                : t.osm.same(osm.raw)}
          </p>
          {p.osm?.link && (
            <p>
              <a href={p.osm.link} rel="noreferrer">
                {t.osm.link}
              </a>
            </p>
          )}
        </section>
      )}

      {toilet.from === "osm" && toilet.link && (
        <p>
          <a href={toilet.link} rel="noreferrer">
            {t.osm.link}
          </a>
        </p>
      )}
      {toilet.from === "list" && (
        <p class="report">
          {l.report ? (
            <a href={l.report} rel="noreferrer">
              {t.report}
            </a>
          ) : (
            <>
              <span class="mute">{t.noReport}</span>{" "}
              <a href={l.url} rel="noreferrer">
                {l.title}
              </a>
            </>
          )}
        </p>
      )}
    </div>
  );
}
