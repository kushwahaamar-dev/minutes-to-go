import { useSpeech } from "../words/context.ts";
import { cityName } from "../words/index.ts";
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

/** The sentence is the controls: the minutes and the city are real selects under bold words. */
export function Sentence(p: SentenceProps) {
  const { w, f } = useSpeech();
  return (
    <header class="sentence">
      <div class="top">
        <a class="wordmark" href="/">
          <Mark />
          {w.app.wordmark}
        </a>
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
      <h1>
        {w.sentence.within}{" "}
        <span class="pick">
          {w.sentence.minutes(p.minutes)}
          <select
            aria-label={w.sentence.minutesLabel}
            value={p.minutes}
            onChange={(e) => p.onMinutes(Number(e.currentTarget.value))}
          >
            {p.minuteChoices.map((m) => (
              <option value={m} key={m}>
                {w.sentence.option(m, f.distance(m * p.metresPerMinute))}
              </option>
            ))}
          </select>
        </span>{" "}
        {w.sentence.of}{" "}
        <span class="pick">
          {cityName(p.city)}
          <select
            aria-label={w.sentence.cityLabel}
            value={p.city}
            onChange={(e) => p.onCity(e.currentTarget.value)}
          >
            {p.cities.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </span>
      </h1>
    </header>
  );
}
