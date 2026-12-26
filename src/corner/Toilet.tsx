import { nextChange, state } from "../hours/index.ts";
import { useSpeech } from "../words/context.ts";
import { untilText } from "./Corner.tsx";
import { intervalsOn } from "./hours.ts";
import type { ToiletProps } from "./props.ts";
import "./corner.css";

const verdictOf = (v: boolean | null, yes: string, no: string, unknown: string) =>
  v === null ? unknown : v ? yes : no;

export function ToiletCard(p: ToiletProps) {
  const { w, f } = useSpeech();
  const t = w.toilet;
  const toilet = p.toilet;
  const now = state(toilet, p.moment, p.list);
  const change = nextChange(toilet, p.moment, p.list);

  const line =
    toilet.from === "osm"
      ? t.onlyMapped
      : now === "open"
        ? change === null
          ? t.openAlways
          : t.openUntil(untilText(f, w.corner.nextDay, change))
        : now === "shut"
          ? change === null
            ? t.shut
            : t.shutUntil(untilText(f, w.corner.nextDay, change))
          : now === "out"
            ? t.out
            : t.unsure;

  const today = intervalsOn(toilet.hours, p.moment.date);
  const hoursToday =
    toilet.hours.read !== "read"
      ? t.hoursNone
      : today === null || today.length === 0
        ? t.hoursNone
        : today.map(([a, b]) => `${f.time(a)} to ${f.time(b)}`).join(", ");

  const l = p.list.list;
  const yes = t.yes;
  const check = toilet.check;
  return (
    <div class="toilet">
      <h2>{toilet.name}</h2>
      {toilet.where && <p class="mute">{toilet.where}</p>}
      <p class="headline">{line}</p>
      {toilet.urinalOnly && <p>{t.urinal}</p>}
      {!p.joined && <p>{t.unjoined}</p>}
      {toilet.note && <p>{toilet.note}</p>}
      <dl>
        <dt>{t.hoursToday}</dt>
        <dd>{hoursToday}</dd>
        {toilet.hours.raw && (
          <>
            <dt>{t.hoursWords}</dt>
            <dd>{toilet.hours.raw}</dd>
          </>
        )}
        <dt>{t.price}</dt>
        <dd>{toilet.price ?? verdictOf(toilet.free, t.free, t.no, t.unknown)}</dd>
        <dt>{t.stepFree}</dt>
        <dd>{verdictOf(toilet.stepFree, yes, t.no, t.unknown)}</dd>
        <dt>{t.baby}</dt>
        <dd>{verdictOf(toilet.baby, yes, t.no, t.unknown)}</dd>
        <dt>{t.who}</dt>
        <dd>{t.access[toilet.access]}</dd>
      </dl>
      {check && (
        <p>
          {t.checked(t.verdicts[check.verdict], check.words, check.source, check.date)}
        </p>
      )}
      <p class="mute">{t.from(l.title, l.owner, l.fetched)}</p>
      {toilet.touched && <p class="mute">{t.touched(toilet.touched)}</p>}
      <p class="links">
        {toilet.link && (
          <a href={toilet.link} rel="noreferrer">
            {t.listPage}
          </a>
        )}
        {l.report && (
          <a href={l.report} rel="noreferrer">
            {t.report}
          </a>
        )}
      </p>
    </div>
  );
}
