import { Fragment } from "preact";
import { useSpeech } from "../words/context.ts";
import { pieces } from "../words/template.ts";
import { withLanguage } from "../words/choose.ts";
import type { SentenceProps } from "./props.ts";
import "./sentence.css";

const Mark = () => (
  <svg class="mark" viewBox="0 0 16 16" aria-hidden="true">
    <rect x="3" y="1.5" width="10" height="13" />
    <path d="M8 1.5v13M3 7h10" />
  </svg>
);

const Search = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="m15 15 6 6" />
  </svg>
);

const Menu = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

/** The sentence is the controls: bold words, one a real select, one a button that opens the cities. */
export function Sentence(p: SentenceProps) {
  const { w, f, lang } = useSpeech();
  const s = w.sentence;
  return (
    <header class="sentence">
      <a class="wordmark" href={withLanguage(lang, "/")}>
        <Mark />
        {w.app.wordmark}
      </a>
      <div class="tools">
        <button
          class="btn square"
          type="button"
          aria-label={w.app.find}
          onClick={p.onFind}
        >
          <Search />
        </button>
        <button
          class="btn square"
          type="button"
          aria-label={w.app.menu}
          onClick={p.onMenu}
        >
          <Menu />
        </button>
      </div>
      {/* The page's one heading is the city's own, below the map; this sentence is a line of controls. */}
      <h1 role="none">
        {pieces(s.template).map((piece, i) =>
          typeof piece === "string" ? (
            piece
          ) : piece.slot === "minutes" ? (
            <Fragment key={i}>
              <span class="pick">
                {s.minutes(f, p.minutes)}
                <select
                  aria-label={s.minutesLabel}
                  value={p.minutes}
                  onChange={(e) => p.onMinutes(Number(e.currentTarget.value))}
                >
                  {p.minuteChoices.map((m) => (
                    <option value={m} key={m}>
                      {s.option(f, m, f.distance(m * p.metresPerMinute))}
                    </option>
                  ))}
                </select>
              </span>{" "}
              <span class="metres fact">{f.distance(p.minutes * p.metresPerMinute)}</span>
            </Fragment>
          ) : (
            <button
              key={i}
              class="pick"
              type="button"
              aria-haspopup="dialog"
              aria-label={s.cityLabel(p.cityName)}
              onClick={p.onCity}
            >
              {w.cities.in(p.city)}
            </button>
          ),
        )}
      </h1>
    </header>
  );
}
