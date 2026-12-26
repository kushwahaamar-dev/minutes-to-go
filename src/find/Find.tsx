import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { useSpeech } from "../words/context.ts";
import type { FindProps } from "./props.ts";
import { search } from "./search.ts";
import "./find.css";

export function Find(p: FindProps) {
  const { w } = useSpeech();
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const found = useMemo(() => search(p.spots, text), [p.spots, text]);
  return (
    <div class="find">
      <label>
        <span class="visually-hidden">{w.find.label}</span>
        <input
          ref={input}
          type="search"
          placeholder={w.find.label}
          autocomplete="off"
          autocapitalize="off"
          spellcheck={false}
          maxLength={80}
          value={text}
          onInput={(e) => setText(e.currentTarget.value)}
        />
      </label>
      <button class="btn" type="button" onClick={p.onLocate}>
        {w.find.locate}
      </button>
      <p class="mute" role="status">
        {p.message === "looking"
          ? w.find.locating
          : p.message === "outside"
            ? w.find.outside
            : p.message === "denied"
              ? w.find.denied
              : text.length >= 2 && found.length === 0
                ? w.find.none
                : w.find.stays}
      </p>
      <ul class="results">
        {found.map((s) => (
          <li key={`${s.text}${s.x}${s.y}`}>
            <button type="button" onClick={() => p.onPick(s)}>
              <span class="name">{s.text}</span>
              <span class="mute">
                {w.find.kinds[s.kind]}
                {s.area ? `, ${s.area}` : ""}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
