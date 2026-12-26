/** Where each city is, by its id. A city that is not here is listed last, without a country. */
export const PLACES: Record<string, { country: string }> = {
  newyork: { country: "us" },
  sanfrancisco: { country: "us" },
  paris: { country: "fr" },
  lyon: { country: "fr" },
  strasbourg: { country: "fr" },
  berlin: { country: "de" },
  munich: { country: "de" },
  cologne: { country: "de" },
  freiburg: { country: "de" },
  rostock: { country: "de" },
  bologna: { country: "it" },
  vienna: { country: "at" },
  hongkong: { country: "cn" },
  brisbane: { country: "au" },
  wellington: { country: "nz" },
};

export interface CityChoice {
  id: string;
  name: string;
}

export interface CityGroup {
  /** Null for cities with no place in the table. */
  country: string | null;
  /** The heading: the country's name. */
  title: string;
  cities: CityChoice[];
}

/** Lower case, without accents, so that "munchen" finds "München". */
const plain = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/ß/g, "ss").toLocaleLowerCase();

interface Words {
  locale: string;
  countryName(code: string): string;
  otherCities: string;
}

/**
 * The cities by country, countries and cities each by name in the page's language. With a query,
 * only the cities whose name or whose country's name has it in it, wherever it stands.
 */
export function grouped(cities: CityChoice[], words: Words, query = ""): CityGroup[] {
  const collator = new Intl.Collator(words.locale);
  const wanted = plain(query.trim());
  const by = new Map<string | null, CityChoice[]>();
  for (const c of cities) {
    const country = PLACES[c.id]?.country ?? null;
    const title = country ? words.countryName(country) : words.otherCities;
    if (wanted && !plain(c.name).includes(wanted) && !plain(title).includes(wanted))
      continue;
    by.set(country, [...(by.get(country) ?? []), c]);
  }
  const groups = [...by].map(([country, inside]) => ({
    country,
    title: country ? words.countryName(country) : words.otherCities,
    cities: inside.sort((a, b) => collator.compare(a.name, b.name)),
  }));
  return groups.sort(
    (a, b) =>
      Number(a.country === null) - Number(b.country === null) ||
      collator.compare(a.title, b.title),
  );
}
