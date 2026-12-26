import { useMemo, useState } from "preact/hooks";
import { withLanguage } from "../words/choose.ts";
import { useSpeech } from "../words/context.ts";
import { grouped, type CityChoice } from "./places.ts";
import "./cities.css";

interface CitiesProps {
  cities: CityChoice[];
  city: string;
  onPick(id: string): void;
}

/** The cities by country, a search over them, and the way to ask for another at the end. */
export function Cities(p: CitiesProps) {
  const { w, f, lang } = useSpeech();
  const s = w.sentence;
  const [query, setQuery] = useState("");
  const groups = useMemo(
    () =>
      grouped(
        p.cities,
        {
          locale: f.locale,
          countryName: (code) => s.countries[code] ?? code,
          otherCities: s.otherCities,
        },
        query,
      ),
    [p.cities, f.locale, s, query],
  );
  const found = groups.reduce((n, g) => n + g.cities.length, 0);
  return (
    <div class="cities">
      <input
        class="field search"
        type="search"
        value={query}
        placeholder={s.searchHint}
        aria-label={s.searchLabel}
        autocomplete="off"
        onInput={(e) => setQuery(e.currentTarget.value)}
      />
      <p class="mute found" role="status">
        {query && (found ? s.found(f, found) : s.noneFound)}
      </p>
      {groups.map((g) => (
        <section key={g.country ?? "other"}>
          <h3>{g.title}</h3>
          <ul>
            {g.cities.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  aria-current={c.id === p.city ? "true" : undefined}
                  onClick={() => p.onPick(c.id)}
                >
                  <span class="name">{c.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <a class="missing" href={`${withLanguage(lang, "/how")}#missing`}>
        {s.notHere}
      </a>
    </div>
  );
}
