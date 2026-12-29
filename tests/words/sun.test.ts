import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SUNRISE, SUNSET, type CityList } from "../../src/core/types.ts";
import { en } from "../../src/words/en/index.ts";
import { formatFor } from "../../src/words/format.ts";

const lists = new URL("../../lists/", import.meta.url);
const all: [string, CityList][] = readdirSync(lists)
  .filter((f) => f.endsWith(".json"))
  .map((f) => [f.slice(0, -5), JSON.parse(readFileSync(new URL(f, lists), "utf8"))]);

describe("an interval that ends at sunrise or sunset", () => {
  const f = formatFor("en", "brisbane");
  const t = en.toilet.hours;
  const c = en.corner;

  it("is said with the sun's own word, never as a time of day", () => {
    expect(t.span(f, SUNRISE, SUNSET)).toBe("sunrise to sunset");
    expect(t.span(f, 8 * 60, SUNSET)).toBe("8 am to sunset");
    expect(t.span(f, SUNRISE, 18 * 60 + 15)).toBe("sunrise to 6:15 pm");
    expect(c.span(f, SUNRISE, SUNSET)).toBe("from sunrise to sunset");
    expect(c.untilText(f, SUNSET, "2026-12-30")).toBe("sunset");
  });

  it("reads right on every interval of every list", () => {
    let seen = 0;
    for (const [id, list] of all) {
      const g = formatFor("en", id);
      for (const toilet of list.toilets)
        for (const season of toilet.hours.seasons)
          for (const day of season.week)
            for (const [a, b] of day) {
              const text = t.span(g, a, b);
              expect(text, `${id} ${toilet.name}`).not.toMatch(/NaN|undefined|-\d/);
              if (a < 0 || b < 0) {
                seen++;
                expect(text).toMatch(/sunrise|sunset/);
              }
            }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it("leaves winter and summer to the dates, so a southern city's seasons are not swapped", () => {
    expect(t.season(f, "04-01", "09-30")).toBe("1 April to 30 September");
    expect(t.season(formatFor("en", "wellington"), "10-01", "03-31")).toBe(
      "1 October to 31 March",
    );
    for (const text of Object.values(en.toilet.hours).filter(
      (v) => typeof v === "string",
    ))
      expect(text as string).not.toMatch(/\b(winter|summer|spring|autumn)\b/i);
  });
});
