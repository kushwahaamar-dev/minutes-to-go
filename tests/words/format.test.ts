import { describe, expect, it } from "vitest";
import { SUNRISE, SUNSET } from "../../src/core/types.ts";
import { formatFor } from "../../src/words/format.ts";

/** Languages write a space before a percent sign; which kind of space is theirs to choose. */
const plain = (s: string) => s.replace(/\s/g, " ");

describe("format", () => {
  const paris = formatFor("en", "paris");
  const york = formatFor("en", "newyork");

  it("writes figures with a comma for thousands", () => {
    expect(paris.number(1097)).toBe("1,097");
    expect(formatFor("de", "berlin").number(1097)).toBe("1.097");
  });

  it("writes the first of the month 1er in French and 1° in Italian, and 1 097 with a whole no-break space", () => {
    expect(formatFor("fr", "paris").date("2026-12-01")).toBe(
      "1er\u00a0décembre\u00a02026",
    );
    expect(formatFor("it", "bologna").date("2026-12-01")).toBe("1\u00b0 dicembre 2026");
    expect(formatFor("it", "bologna").date("2026-12-11")).toBe("11 dicembre 2026");
    expect(formatFor("fr", "paris").number(1097)).toBe("1\u00a0097");
    expect(formatFor("es", "newyork").number(1097)).toBe("1.097");
    expect(formatFor("it", "bologna").number(1097)).toBe("1.097");
  });

  it("writes every count as figures, whatever the size", () => {
    for (const n of [0, 1, 7, 15, 19, 20, 1097]) {
      for (const f of [paris, york, formatFor("de", "berlin")])
        expect(f.count(n)).toBe(f.number(n));
    }
  });

  it("writes times on 24 hours, and with am and pm where people there do", () => {
    expect(paris.time(23 * 60)).toBe("23:00");
    expect(paris.time(8 * 60 + 5)).toBe("08:05");
    expect(york.time(23 * 60)).toBe("11 pm");
    expect(york.time(0)).toBe("12 am");
    expect(york.time(12 * 60)).toBe("12 pm");
    expect(york.time(16 * 60 + 15)).toBe("4:15 pm");
    expect(paris.time(1440 + 90)).toBe("01:30");
    expect(york.time(-15)).toBe("11:45 pm");
  });

  it("writes 2 pm and 6:15 pm in Brisbane and Wellington, and 24 hours in other languages", () => {
    for (const city of ["brisbane", "wellington", "sanfrancisco"]) {
      const f = formatFor("en", city);
      expect(f.time(14 * 60)).toBe("2 pm");
      expect(f.time(18 * 60 + 15)).toBe("6:15 pm");
    }
    expect(formatFor("de", "brisbane").time(14 * 60)).toBe("14:00");
    expect(formatFor("fr", "newyork").time(18 * 60 + 15)).toBe("18:15");
  });

  it("names sunrise and sunset where an interval ends at one", () => {
    expect(paris.time(SUNRISE)).toBe("sunrise");
    expect(paris.time(SUNSET)).toBe("sunset");
    expect(formatFor("de", "berlin").time(SUNSET)).toBe("Sonnenuntergang");
  });

  describe("distances", () => {
    it("rounds metres to 10 below 300 and to a tenth of a kilometre above", () => {
      expect(paris.distance(144)).toBe("140 m");
      expect(paris.distance(216)).toBe("220 m");
      expect(paris.distance(299)).toBe("300 m");
      expect(paris.distance(360)).toBe("0.4 km");
      expect(paris.distance(720)).toBe("0.7 km");
      expect(paris.distance(1080)).toBe("1.1 km");
      expect(paris.distance(5900)).toBe("5.9 km");
      expect(paris.distance(10000)).toBe("10 km");
      expect(formatFor("de", "berlin").distance(1530)).toBe("1,5 km");
    });

    it("says feet to 50 below 1,000 and a tenth of a mile above, in the United States", () => {
      expect(york.distance(144)).toBe("450 ft");
      expect(york.distance(216)).toBe("700 ft");
      expect(york.distance(299)).toBe("1,000 ft");
      expect(york.distance(360)).toBe("0.2 mi");
      expect(york.distance(720)).toBe("0.4 mi");
      expect(york.distance(1080)).toBe("0.7 mi");
      expect(york.distance(5900)).toBe("3.7 mi");
    });

    it("follows the browser's region, and the city only where the region is not known", () => {
      expect(formatFor("en", "paris", "US").distance(720)).toBe("0.4 mi");
      expect(formatFor("en", "newyork", "GB").distance(720)).toBe("0.7 km");
      expect(formatFor("en", "newyork", "US").distance(720)).toBe("0.4 mi");
      expect(formatFor("en", "newyork", undefined).distance(720)).toBe("0.4 mi");
      expect(formatFor("fr", "newyork", "FR").distance(720)).toBe("0,7\u00a0km");
      expect(formatFor("en", "brisbane", undefined).distance(720)).toBe("0.7 km");
    });
  });

  describe("percentages", () => {
    it("says less than 1% for anything lit below one percent, never 0%", () => {
      expect(paris.percent(0)).toBe("0%");
      expect(paris.percent(0.0004)).toBe("less than 1%");
      expect(paris.percent(0.0099)).toBe("less than 1%");
      expect(paris.percent(0.01)).toBe("1%");
      expect(paris.percent(0.544)).toBe("54%");
      expect(paris.percent(1)).toBe("100%");
    });

    it("starts a sentence with a capital", () => {
      expect(paris.percent(0.0004, true)).toBe("Less than 1%");
      expect(paris.percent(0.544, true)).toBe("54%");
      expect(plain(formatFor("de", "berlin").percent(0.0004, true))).toBe(
        "Weniger als 1 %",
      );
    });

    it("does not round almost everything up to all of it", () => {
      expect(paris.percent(0.9951)).toBe("99%");
    });

    it("follows the language", () => {
      expect(plain(formatFor("de", "berlin").percent(0.0004))).toBe("weniger als 1 %");
      expect(plain(formatFor("fr", "paris").percent(0.5))).toBe("50 %");
    });
  });

  describe("plurals", () => {
    const forms = { one: "toilet", other: "toilets" };
    it("picks the plural form", () => {
      expect(paris.plural(1, forms)).toBe("toilet");
      expect(paris.plural(0, forms)).toBe("toilets");
      expect(paris.plural(2, forms)).toBe("toilets");
    });

    it("has every form a language needs", () => {
      const ru = formatFor("fr", "paris");
      expect(ru.plural(1_000_000, { one: "a", many: "de", other: "b" })).toBe("de");
      expect(ru.plural(0, { one: "a", other: "b" })).toBe("a");
      expect(formatFor("es", "paris").plural(2, { one: "a", other: "b" })).toBe("b");
    });
  });

  describe("dates by the language", () => {
    it("writes a date and a weekday in the words of the language and the city", () => {
      expect(paris.dayShort("2026-12-23")).toBe("Wed 23 Dec");
      expect(paris.dayLong("2026-12-23")).toBe("Wednesday 23 December");
      expect(york.dayLong("2026-12-23")).toBe("Wednesday, December 23");
      expect(paris.date("2026-12-26")).toBe("26 December 2026");
      expect(formatFor("de", "berlin").dayLong("2026-12-23")).toBe(
        "Mittwoch, 23. Dezember",
      );
      expect(formatFor("fr", "paris").dayLong("2026-12-23")).toBe(
        "mercredi 23\u00a0décembre",
      );
      expect(formatFor("es", "paris").weekday(2)).toBe("mié");
    });
  });
});
