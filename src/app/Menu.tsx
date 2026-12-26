import { useState } from "preact/hooks";
import type { Lang } from "../core/types.ts";
import { useSpeech } from "../words/context.ts";
import { withLanguage } from "../words/choose.ts";
import { LANGUAGES } from "../words/index.ts";
import { forget, hasKept } from "./remember.ts";

/** The pages, and the language. Links are plain links: the page follows them without loading again. */
export function Menu(p: { lang: Lang; onLang(lang: Lang): void; onShare(): void }) {
  const { w } = useSpeech();
  const [kept, setKept] = useState(hasKept);
  return (
    <nav class="menu">
      <ul>
        <li>
          <a href={withLanguage(p.lang, "/how")}>{w.app.pages.how}</a>
        </li>
        <li>
          <a href={withLanguage(p.lang, "/after-dark")}>{w.app.pages.afterDark}</a>
        </li>
        <li>
          <a href={`${withLanguage(p.lang, "/how")}#missing`}>{w.app.pages.missing}</a>
        </li>
      </ul>
      <button class="btn" type="button" onClick={p.onShare}>
        {w.share.title}
      </button>
      <div class="memory">
        <p class="mute">{kept ? w.app.memory.kept : w.app.memory.forgotten}</p>
        {kept && (
          <button
            class="btn"
            type="button"
            onClick={() => {
              forget();
              setKept(false);
            }}
          >
            {w.app.memory.forget}
          </button>
        )}
      </div>
      {LANGUAGES.length > 1 && (
        <label>
          {w.app.language}{" "}
          <select
            value={p.lang}
            onChange={(e) => p.onLang(e.currentTarget.value as Lang)}
          >
            {LANGUAGES.map((l) => (
              <option value={l} key={l}>
                {w.app.languages[l]}
              </option>
            ))}
          </select>
        </label>
      )}
    </nav>
  );
}
