import { useMemo, useState } from "preact/hooks";
import { withLanguage } from "../words/choose.ts";
import { useSpeech } from "../words/context.ts";
import { listed, type CityChoice } from "./places.ts";
import "./cities.css";

interface CitiesProps {
  cities: CityChoice[];
  city: string;
  onPick(id: string): void;
}

/** The cities by name with their countries beside them, a search over both, and the way to ask for another at the end. */
export function Cities(p: CitiesProps) {
  const { w, f, lang } = useSpeech();
  const s = w.sentence;
  const [query, setQuery] = useState("");
  const rows = useMemo(
    () =>
      listed(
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
        {query && (rows.length ? s.found(f, rows.length) : s.noneFound)}
      </p>
      <ul>
        {rows.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              aria-current={c.id === p.city ? "true" : undefined}
              onClick={() => p.onPick(c.id)}
            >
              <span class="name">{c.name}</span>
              <span class="mute">{c.country}</span>
            </button>
          </li>
        ))}
      </ul>
      <a class="missing" href={`${withLanguage(lang, "/how")}#missing`}>
        {s.notHere}
      </a>
    </div>
  );
}
