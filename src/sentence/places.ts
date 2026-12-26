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

/** A row of the list: the city and its country's name. */
export interface CityRow extends CityChoice {
  /** The country's name, or the word for a city nobody has placed. */
  country: string;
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
 * Every city once, by name in the page's language, each with its country's name. With a query,
 * only the cities whose name or whose country's name has it in it, wherever it stands.
 */
export function listed(cities: CityChoice[], words: Words, query = ""): CityRow[] {
  const collator = new Intl.Collator(words.locale);
  const wanted = plain(query.trim());
  return cities
    .map((c) => {
      const code = PLACES[c.id]?.country;
      return { ...c, country: code ? words.countryName(code) : words.otherCities };
    })
    .filter(
      (c) =>
        !wanted || plain(c.name).includes(wanted) || plain(c.country).includes(wanted),
    )
    .sort((a, b) => collator.compare(a.name, b.name));
}
