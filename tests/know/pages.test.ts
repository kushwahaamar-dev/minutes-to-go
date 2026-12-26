import { describe, expect, it } from "vitest";
import {
  cityPage,
  howPage,
  referenceDay,
  robots,
  sitemap,
} from "../../src/know/index.ts";
import { weekday, dayNumber } from "../../src/hours/dates.ts";
import { holidayOn, state } from "../../src/hours/index.ts";
import { en } from "../../src/words/en/index.ts";
import { esc } from "../../src/know/html.ts";
import { CITIES, factsOf, listOf, numbers, say } from "./helpers.ts";

const TODAY = "2026-12-30";

describe("the reference day", () => {
  it("is a Wednesday after today", () => {
    for (const today of ["2026-12-26", "2026-12-29", "2026-12-30", "2027-03-01"]) {
      const date = referenceDay(today);
      expect(weekday(dayNumber(date))).toBe(2);
      expect(date > today).toBe(true);
    }
  });

  it("is 30 December from 26 December 2026", () => {
    expect(referenceDay("2026-12-26")).toBe("2026-12-30");
  });

  it("skips a day that is a public holiday in any one of the cities", () => {
    expect(holidayOn("paris", dayNumber("2030-12-25"))).not.toBeNull();
    expect(referenceDay("2030-12-18")).not.toBe("2030-12-25");
    // 6 January 2027 is a Wednesday and Epiphany in Vienna and Munich only.
    expect(holidayOn("paris", dayNumber("2027-01-06"))).toBeNull();
    expect(holidayOn("vienna", dayNumber("2027-01-06"))).not.toBeNull();
    expect(referenceDay("2027-01-01")).toBe("2027-01-13");
  });

  it("is the day docs/numbers.json is for", () => {
    expect(weekday(dayNumber(numbers.days.wednesday!))).toBe(2);
    expect(weekday(dayNumber(numbers.days.saturday!))).toBe(5);
    expect(weekday(dayNumber(numbers.days.sunday!))).toBe(6);
  });
});

describe("the page of a city", () => {
  for (const id of CITIES) {
    const list = listOf(id);
    const page = cityPage(id, list, referenceDay(TODAY), say);
    const date = referenceDay(TODAY);

    it(`${id}: a title, a description, 24 hours`, () => {
      expect(page.title).toMatch(/^Public toilets listed as open late in /);
      expect(page.description.length).toBeGreaterThan(60);
      expect(
        page.body.split('<table class="late">')[0]!.match(/<th scope="row">/g),
      ).toHaveLength(24);
    });

    it(`${id}: lists exactly the toilets the engine's rule lists as open at 23:00`, () => {
      const open = list.toilets.filter(
        (t) =>
          t.from === "list" &&
          !t.urinalOnly &&
          state(t, { date, minute: 23 * 60 }, list) === "open",
      );
      const rows =
        page.body.split('<table class="late">')[1]?.match(/<tr>/g)?.length ?? 1;
      expect(rows - 1).toBe(open.length);
    });

    it(`${id}: says where the list comes from, and when`, () => {
      expect(page.body).toContain("How we know");
      expect(page.body).toContain(
        list.list.credit.replace(/&/g, "&amp;").replace(/'/g, "&#39;"),
      );
    });
  }

  it("never says that a toilet is open", () => {
    for (const id of CITIES) {
      const page = cityPage(id, listOf(id), referenceDay(TODAY), say);
      expect(
        page.title + page.description + page.body.replace(/<[^>]*>/g, " "),
      ).not.toMatch(/\b(is|are) open\b/i);
    }
  });
});

describe("how we know", () => {
  const facts = factsOf();
  const page = howPage(facts, numbers, say);
  const text = page.body
    .replace(/<[^>]*>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

  it("counts the same toilets as docs/numbers.json", () => {
    for (const c of facts) expect(c.listed).toBe(numbers.cities[c.id]!.listed);
  });

  it("gives every list its owner, licence, credit line and dates", () => {
    for (const c of facts) {
      for (const s of [c.info.owner, c.info.licence, c.info.credit])
        expect(page.body).toContain(esc(s));
      expect(page.body).toContain(`id="list-${c.id}"`);
    }
  });

  it("has every section the menu and the plan promise, and the author's link", () => {
    for (const id of Object.keys(en.how.sections))
      expect(page.body).toContain(`id="${id}"`);
    expect(page.body).toContain('href="https://amarkushwaha.com"');
    expect(text).toContain("Made by Amar Kushwaha");
  });

  it("says each verdict count the way the lists have them", () => {
    const ny = facts.find((c) => c.id === "newyork")!;
    expect(ny.checks.confirmed + ny.checks.contradicted + ny.checks.nothing).toBe(
      listOf("newyork").toilets.filter((t) => t.check).length,
    );
    expect(ny.contradictedLibraries).toBeGreaterThan(0);
    expect(text).toContain(`${ny.contradictedLibraries} public library branches`);
  });

  it("takes its figures from the code: pace, join distance, age limits", () => {
    expect(text).toContain("at 1.2 metres a second, or 0.8");
    expect(text).toContain("A walk of 10 minutes is 720 metres, or 480 metres slowly");
    expect(text).toContain("within 60 metres");
    expect(text).toContain("more than 45 days old");
    expect(text).toContain("After 365 days");
  });

  it("draws the walk longer than the straight line, with figures measured from the drawing", () => {
    expect(page.body).toContain("<svg");
    expect(text).toMatch(/80 m from the corner, about 1 minute/);
    expect(text).toMatch(/370 m, about 5 minutes/);
  });

  it("keeps to the words the brief allows", () => {
    expect(text).not.toMatch(
      /\b(accident|desperate|emergency|sufferer|patient|leash)\b/i,
    );
    expect(text).not.toMatch(/\b(is|are) open\b/i);
    // the credit lines are the owners' words, and one of them has a dash
    const ours = facts.reduce((t, c) => t.replace(c.info.credit, ""), text);
    expect(ours).not.toMatch(/!|—|–/);
  });
});

describe("sitemap and robots", () => {
  it("lists each page once, with absolute addresses", () => {
    const xml = sitemap([
      { path: "/", changed: "2026-12-26" },
      { path: "/paris", changed: "2026-12-26" },
    ]);
    expect(xml.match(/<loc>https:\/\/[^<]+<\/loc>/g)).toHaveLength(2);
    expect(xml).toContain("<lastmod>2026-12-26</lastmod>");
  });

  it("points robots.txt at the sitemap", () => {
    expect(robots()).toMatch(/^Sitemap: https:\/\/.+\/sitemap\.xml$/m);
  });
});
