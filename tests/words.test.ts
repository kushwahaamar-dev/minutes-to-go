import { describe, expect, it } from "vitest";
import { capital, formatFor } from "../src/words/format.ts";

describe("format", () => {
  const paris = formatFor("en", "paris");
  const york = formatFor("en", "newyork");

  it("writes figures with a comma for thousands", () => {
    expect(paris.number(1097)).toBe("1,097");
    expect(formatFor("de", "berlin").number(1097)).toBe("1.097");
  });

  it("says counts under 20 in words and larger ones in figures", () => {
    expect(paris.count(0)).toBe("no");
    expect(paris.count(15)).toBe("fifteen");
    expect(paris.count(19)).toBe("nineteen");
    expect(paris.count(20)).toBe("20");
    expect(formatFor("fr", "paris").count(15)).toBe("15");
    expect(capital(paris.count(15))).toBe("Fifteen");
  });

  it("writes times on 24 hours, and in American English with am and pm", () => {
    expect(paris.time(23 * 60)).toBe("23:00");
    expect(paris.time(8 * 60 + 5)).toBe("08:05");
    expect(york.time(23 * 60)).toBe("11 pm");
    expect(york.time(0)).toBe("12 am");
    expect(york.time(12 * 60)).toBe("12 pm");
    expect(york.time(16 * 60 + 15)).toBe("4:15 pm");
    expect(paris.time(1440 + 90)).toBe("01:30");
    expect(york.time(-15)).toBe("11:45 pm");
  });

  it("writes distances in metres and kilometres", () => {
    expect(paris.distance(412.4)).toBe("412 m");
    expect(paris.distance(1530)).toBe("1.5 km");
    expect(formatFor("de", "berlin").distance(1530)).toBe("1,5 km");
  });

  it("picks the plural form", () => {
    const forms = { one: "toilet", other: "toilets" };
    expect(paris.plural(1, forms)).toBe("toilet");
    expect(paris.plural(0, forms)).toBe("toilets");
    expect(paris.plural(2, forms)).toBe("toilets");
  });
});
