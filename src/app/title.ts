import { wordsFor } from "../words/languages.ts";
import type { Store } from "./store.ts";

/**
 * The tab's title follows the page, the city and the language. Built pages carry their own; this keeps
 * the title right when "/" becomes a city, or the visitor changes city or language without a new load.
 */
export function keepTitle(store: Store) {
  const set = () => {
    const { page, city, lang } = store.get();
    const w = wordsFor(lang);
    const title =
      page === "how"
        ? w.know.how.title
        : page === "after-dark"
          ? w.know.afterDark.title
          : w.know.city.title(w.cities.name(city));
    if (document.title !== title) document.title = title;
  };
  set();
  store.subscribe(set);
}
