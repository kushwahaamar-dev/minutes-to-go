import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { useSpeech } from "../words/context.ts";
import type { FindProps } from "./props.ts";
import { indexFor } from "./search.ts";
import "./find.css";

export function Find(p: FindProps) {
  const { w, f } = useSpeech();
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLUListElement>(null);
  useEffect(() => input.current?.focus(), []);
  const found = useMemo(
    () => (p.streets ? indexFor(p.streets).search(text, p.centre) : []),
    [p.streets, text],
  );

  const refused = p.message && p.message !== "looking" ? w.find.refused[p.message] : null;
  const position = p.beyond
    ? p.beyond.kind === "in"
      ? w.find.youAreIn(p.beyond.city)
      : w.find.outsideAll(p.beyond.city, f.distance(p.beyond.metres))
    : p.message === "looking"
      ? w.find.looking
      : typeof refused === "function"
        ? refused(p.city)
        : refused;
  const status = !p.streets
    ? w.find.loading
    : text.trim().length >= 2
      ? found.length === 0
        ? w.find.none(p.city)
        : w.find.found(found.length)
      : null;

  const buttons = () => [...(results.current?.querySelectorAll("button") ?? [])];
  const step = (from: Element | null, by: 1 | -1) => {
    const all = buttons();
    const next = all[all.indexOf(from as HTMLButtonElement) + by];
    if (next) next.focus();
    else if (by === -1) input.current?.focus();
  };

  return (
    <div class="find">
      <input
        ref={input}
        class="field"
        type="search"
        aria-label={w.find.label}
        placeholder={w.find.label}
        enterkeyhint="search"
        autocomplete="off"
        autocapitalize="off"
        spellcheck={false}
        maxLength={80}
        value={text}
        onInput={(e) => setText(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && found[0]) p.onPick(found[0].spot);
          if (e.key === "ArrowDown") {
            e.preventDefault();
            buttons()[0]?.focus();
          }
        }}
      />
      <div class="locate">
        <button class="btn" type="button" onClick={p.onLocate}>
          {w.find.locate}
        </button>
        <p class="mute">{w.find.stays}</p>
      </div>
      <p class="position" role="status">
        {position}
      </p>
      {p.beyond?.kind === "in" && (
        <button class="btn" type="button" onClick={p.beyond.onOpen}>
          {w.find.openCity(p.beyond.city)}
        </button>
      )}
      <p class="status mute" role="status">
        {status}
      </p>
      <ul
        class="results"
        ref={results}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          step(document.activeElement, e.key === "ArrowDown" ? 1 : -1);
        }}
      >
        {found.map((r) => (
          <li key={`${r.spot.text}${r.spot.x}${r.spot.y}`}>
            <button type="button" onClick={() => p.onPick(r.spot)}>
              <span class="name">{r.spot.text}</span>
              <span class="mute">
                {w.find.kinds[r.spot.kind]}
                {r.area ? `, ${r.area}` : ""}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
