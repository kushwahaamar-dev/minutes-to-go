import { useMemo } from "preact/hooks";
import { cityFacts, howPage } from "../know/index.ts";
import { useSpeech } from "../words/context.ts";
import type { HowProps } from "./props.ts";

/** The page is written by `howPage` from the lists, so it reads the same here and in the plain HTML the build writes. */
export function How(p: HowProps) {
  const { w } = useSpeech();
  const { cities, numbers } = p;
  const body = useMemo(
    () =>
      cities && numbers
        ? howPage(
            cities.map((c) => cityFacts(c.id, c.name, c.list, numbers, p.date)),
            numbers,
          ).body
        : null,
    [cities, numbers, p.date],
  );
  return body ? (
    <article class="prose" dangerouslySetInnerHTML={{ __html: body }} />
  ) : (
    <article class="prose">
      <h1>{w.how.title}</h1>
      <p class="mute">{w.how.loading}</p>
    </article>
  );
}
