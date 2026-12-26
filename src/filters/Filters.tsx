import { useSpeech } from "../words/context.ts";
import type { Filter } from "./counts.ts";
import type { ActiveFiltersProps, DroppedProps, FiltersProps } from "./props.ts";
import "./filters.css";

export function Filters(p: FiltersProps) {
  const { w, f } = useSpeech();
  const row = (key: Filter, label: string, on: boolean, set: (on: boolean) => void) => {
    const silent = p.silent.includes(key);
    const count = p.counts?.[key];
    const text = silent
      ? w.filters.notInList
      : count
        ? w.filters.count(f.number(count.on), f.number(count.off))
        : "";
    return (
      <label class="check" data-silent={silent || undefined}>
        <input
          type="checkbox"
          checked={on && !silent}
          disabled={silent}
          onChange={(e) => set(e.currentTarget.checked)}
        />
        <span class="label">{label}</span>
        <span class="count fact">{text}</span>
      </label>
    );
  };
  return (
    <fieldset class="filters">
      <legend>{w.filters.title}</legend>
      {row("stepFree", w.filters.stepFree, p.stepFree, p.onStepFree)}
      {row("free", w.filters.free, p.free, p.onFree)}
      {row("baby", w.filters.baby, p.baby, p.onBaby)}
      <p class="mute note">
        {w.filters.counting(p.time)} {w.filters.unknown}
      </p>
      <label class="check wide">
        <input
          type="checkbox"
          checked={p.slow}
          onChange={(e) => p.onSlow(e.currentTarget.checked)}
        />
        <span class="label">{w.filters.slow}</span>
        <span class="count">
          {w.filters.slowCount(
            p.minutes,
            f.distance(p.metres.normal),
            f.distance(p.metres.slow),
          )}
        </span>
      </label>
      <details class="walk">
        <summary>{w.filters.walkingLink}</summary>
        <p class="mute note">{w.filters.walking(f, p.speed.normal, p.speed.slow)}</p>
      </details>
    </fieldset>
  );
}

/** What is switched on, in words, on the main screen. */
export function ActiveFilters(p: ActiveFiltersProps) {
  const { w, f } = useSpeech();
  const a = w.filters.active;
  const needs = [
    ...(p.stepFree ? [a.stepFree] : []),
    ...(p.free ? [a.free] : []),
    ...(p.baby ? [a.baby] : []),
  ];
  if (needs.length === 0 && !p.slow) return null;
  const list = new Intl.ListFormat(f.locale, { type: "conjunction" }).format(needs);
  return (
    <p class="active-filters">
      <span>
        {needs.length > 0 && `${a.lead} ${list}. `}
        {p.slow && a.slow(f, p.slowSpeed)}
      </span>{" "}
      <button class="link" type="button" onClick={p.onChange}>
        {a.change}
      </button>
    </p>
  );
}

/** Said once: what a link or this device asked for that the city's list could not answer, and was left out. */
export function DroppedFilters(p: DroppedProps) {
  const { w, f } = useSpeech();
  if (p.dropped.length === 0) return null;
  const what = new Intl.ListFormat(f.locale, { type: "conjunction" }).format(
    p.dropped.map((d) => w.filters.dropped[d]),
  );
  return (
    <p class="active-filters" role="status">
      {w.filters.dropped.said(what, p.dropped.length)}
    </p>
  );
}
