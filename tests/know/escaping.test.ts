import { describe, expect, it } from "vitest";
import type { CityList, Toilet } from "../../src/core/types.ts";
import { cityFacts, cityPage, howPage } from "../../src/know/index.ts";
import { esc, link } from "../../src/know/html.ts";
import { listOf, numbers, say } from "./helpers.ts";

const HOSTILE = [
  "<script>alert(1)</script>",
  '"><img src=x onerror=alert(1)>',
  "Tom & Jerry's <b>Café</b>",
  "</td></tr></table><h1>x</h1>",
];

/** A copy of a real list in which every text a list controls is hostile. */
function poisoned(id: string, text: string): CityList {
  const real = listOf(id);
  const toilets: Toilet[] = real.toilets.map((t) => ({
    ...t,
    name: text,
    where: text,
    hours: { ...t.hours, raw: text },
  }));
  return {
    ...real,
    toilets,
    list: {
      ...real.list,
      title: text,
      owner: text,
      licence: text,
      licenceUrl: `javascript:${text}`,
      url: `javascript:${text}`,
      credit: text,
      report: `javascript:${text}`,
    },
  };
}

describe("hostile names in a list", () => {
  for (const text of HOSTILE) {
    it(`city page: ${text}`, () => {
      const page = cityPage("paris", poisoned("paris", text), "2026-12-30", say);
      const html = page.title + page.description + page.body;
      expect(html).not.toMatch(/<script|<img|<b>/i);
      expect(page.body.match(/<h1>/g)).toHaveLength(1);
      expect(page.body.match(/<table/g)).toHaveLength(2);
      expect(page.body).toContain(esc(text));
    });

    it(`how page: ${text}`, () => {
      const list = poisoned("paris", text);
      const facts = cityFacts("paris", "Paris", list, numbers, "2026-12-30");
      const html = howPage([facts], numbers, say).body;
      expect(html).not.toMatch(/<script|<img|<b>|href="javascript/i);
      expect(html.match(/<h1>/g)).toHaveLength(1);
    });
  }

  it("links only to web addresses", () => {
    expect(link("javascript:alert(1)", "x")).toBe("x");
    expect(link('https://example.org/?a=1&b="2"', "x")).toBe(
      '<a href="https://example.org/?a=1&amp;b=&quot;2&quot;" rel="noreferrer">x</a>',
    );
  });
});
