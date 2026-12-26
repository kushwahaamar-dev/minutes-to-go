import { useSpeech } from "../words/context.ts";
import { grouped, type CityChoice } from "./places.ts";
import "./cities.css";

interface CitiesProps {
  cities: CityChoice[];
  city: string;
  onPick(id: string): void;
}

/** The cities by region, each with its country, and the way to ask for another at the end. */
export function Cities(p: CitiesProps) {
  const { w, f } = useSpeech();
  const groups = grouped(p.cities, f.locale);
  return (
    <div class="cities">
      {groups.map((g) => (
        <section key={g.region ?? "other"}>
          <h3>{g.region ? w.sentence.regions[g.region] : w.sentence.otherCities}</h3>
          <ul>
            {g.cities.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  aria-current={c.id === p.city ? "true" : undefined}
                  onClick={() => p.onPick(c.id)}
                >
                  <span class="name">{c.name}</span>
                  {c.country && (
                    <span class="mute">
                      {w.sentence.countries[c.country] ?? c.country}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <a class="missing" href="/how#missing">
        {w.sentence.notHere}
      </a>
    </div>
  );
}
