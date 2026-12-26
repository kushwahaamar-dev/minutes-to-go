import { useSpeech } from "../words/context.ts";
import type { HowProps } from "./props.ts";
import "./how.css";

export function How(p: HowProps) {
  const { w } = useSpeech();
  const h = w.how;
  return (
    <article class="how">
      <h1>{h.title}</h1>
      <p>{h.intro}</p>
      <section>
        <h2>{h.rules.title}</h2>
        <ul>
          {h.rules.items.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <section>
        <h2>{h.distance.title}</h2>
        <p>{h.distance.text}</p>
      </section>
      <section>
        <h2>{h.lists.title}</h2>
        {p.lists ? (
          <ul>
            {p.lists.map((l) => (
              <li key={l.id}>
                <b>{l.name}.</b>{" "}
                {h.lists.row(l.info.title, l.info.owner, l.info.licence, l.info.fetched)}{" "}
                <a href={l.info.url} rel="noreferrer">
                  {new URL(l.info.url).hostname}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p class="mute">{h.lists.loading}</p>
        )}
        <p>{h.lists.stale}</p>
      </section>
      <section>
        <h2>{h.numbers.title}</h2>
        <p>{h.numbers.text}</p>
        <p>
          <a href="/numbers.json">{h.numbers.link}</a>
        </p>
      </section>
      <section>
        <h2>{h.privacy.title}</h2>
        <p>{h.privacy.text}</p>
      </section>
      <section id="missing">
        <h2>{h.missing.title}</h2>
        <p>{h.missing.text}</p>
        <h3>{h.left.title}</h3>
        <ul>
          {h.left.items.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p>{h.missing.letter}</p>
        <blockquote>{h.missing.letterText}</blockquote>
      </section>
    </article>
  );
}
