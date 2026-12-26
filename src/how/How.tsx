import { useEffect, useMemo, useRef } from "preact/hooks";
import { cityFacts, howPage } from "../know/index.ts";
import { useSpeech } from "../words/context.ts";
import type { HowProps } from "./props.ts";

/** Opens the row an address points at, and brings it into view. */
function openRow(root: HTMLElement, id: string) {
  const row = id ? root.querySelector(`#${CSS.escape(id)}`) : null;
  if (row instanceof HTMLDetailsElement) {
    row.open = true;
    row.scrollIntoView();
  }
}

/** The page is written by `howPage` from the lists, so it reads the same here and in the plain HTML the build writes. */
export function How(p: HowProps) {
  const say = useSpeech();
  const { w } = say;
  const { cities, numbers } = p;
  const article = useRef<HTMLElement>(null);
  const body = useMemo(
    () =>
      cities && numbers
        ? howPage(
            cities.map((c) => cityFacts(c.id, c.name, c.list, numbers, p.date)),
            numbers,
            say,
          ).body
        : null,
    [cities, numbers, p.date, say],
  );
  useEffect(() => {
    if (body && article.current) openRow(article.current, location.hash.slice(1));
  }, [body]);
  return body ? (
    <article class="prose" ref={article} dangerouslySetInnerHTML={{ __html: body }} />
  ) : (
    <article class="prose">
      <h1>{w.how.title}</h1>
      <p class="mute">{w.how.loading}</p>
    </article>
  );
}
