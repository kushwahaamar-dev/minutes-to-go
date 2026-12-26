import { describe, expect, it } from "vitest";
import { MIN_READABLE, SHORT_LIST, howPage, cityPage } from "../../src/know/index.ts";
import { speech } from "../../src/words/speech.ts";
import { CITIES, factsOf, listOf, numbers, say } from "./helpers.ts";

const all = factsOf();
const plain = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

const rows = (body: string) => body.match(/<details [^>]*class="city"[^>]*>/g) ?? [];

describe("each city is one folded row", () => {
  const page = howPage(all, numbers, say);

  it("has one row for every city, sixteen or fourteen or seven", () => {
    expect(all.length).toBeGreaterThanOrEqual(15);
    expect(rows(page.body)).toHaveLength(all.length);
    for (const n of [7, 14, 16]) {
      const some = [...all, ...all]
        .slice(0, n)
        .map((c, i) => ({ ...c, id: `${c.id}${i}` }));
      expect(rows(howPage(some, numbers, say).body)).toHaveLength(n);
    }
  });

  it("shows the name, the entries, the count listed as open at 23:00 and the day the list was taken in the row itself", () => {
    for (const c of all) {
      const summary = page.body.split(`id="list-${c.id}"`)[1]!.split("</summary>")[0]!;
      const text = plain(summary);
      expect(text).toContain(c.name);
      expect(text).toContain(`${c.listed.toLocaleString("en")} entries`);
      expect(text).toMatch(
        new RegExp(`${c.openAt23.toLocaleString("en")} listed as open at 23:00`),
      );
      expect(text).toMatch(/Taken \d{1,2} \w+ 2026/);
    }
  });

  it("puts the source, licence, credit line and known faults inside the row", () => {
    for (const c of all) {
      const row = page.body.split(`id="list-${c.id}"`)[1]!.split("</details>")[0]!;
      expect(row).toContain(c.info.url.replace(/&/g, "&amp;"));
      expect(plain(row)).toContain(c.info.licence);
      expect(plain(row)).toContain(c.info.credit);
    }
    const york = page.body.split('id="list-newyork"')[1]!.split("</details>")[0]!;
    expect(york).toContain("Known to be wrong or missing");
  });

  it("is closed in the app and open in the page the build writes, where no script can open it", () => {
    expect(page.body).not.toMatch(/<details [^>]*\bopen\b/);
    const written = howPage(all, numbers, say, { open: true }).body;
    expect(written.match(/<details [^>]* open>/g)).toHaveLength(all.length);
    expect(plain(written)).toContain("Known to be wrong or missing");
  });

  it("is in alphabetical order", () => {
    const names = all.map((c) => c.name).sort((a, b) => a.localeCompare(b, "en"));
    const order = [...page.body.matchAll(/<span class="name">([^<]+)<\/span>/g)].map(
      (m) => m[1],
    );
    expect(order).toEqual(names);
  });

  it("is where the link on each city's page points", () => {
    for (const id of CITIES) {
      const link = /href="(\/how#list-\w+)"/.exec(
        cityPage(id, listOf(id), "2026-12-30", say).body,
      );
      expect(link?.[1], id).toBe(`/how#list-${id}`);
      expect(page.body, id).toContain(`id="list-${id}"`);
    }
  });
});

describe("the rule for cities", () => {
  const page = howPage(all, numbers, say);

  it("says in one sentence what a city needs", () => {
    const sentence =
      "A city is taken only when at least 60 percent of the toilets on its list that anyone may use, that work and that are more than a urinal have hours we can read.";
    expect(plain(page.body)).toContain(sentence);
    expect(MIN_READABLE).toBe(0.6);
  });

  it("holds every city to it, counted on the toilets that anyone may use, that work and that are more than a urinal", () => {
    for (const c of all) {
      const list = listOf(c.id);
      const could = list.toilets.filter(
        (t) => t.from === "list" && t.working && t.access === "public" && !t.urinalOnly,
      );
      const read = could.filter((t) => t.hours.read === "read");
      expect(c.could, c.id).toBe(could.length);
      expect(c.readable, c.id).toBe(read.length);
      expect(c.readable / c.could, c.id).toBeGreaterThanOrEqual(MIN_READABLE);
    }
  });

  it("gives the table's share from the same count", () => {
    const paris = all.find((c) => c.id === "paris")!;
    const share = Math.round((paris.readable / paris.could) * 100);
    expect(plain(page.body)).toMatch(
      new RegExp(`Paris [\\d,]+ [\\d,]+ ${paris.could} ${share}%`),
    );
  });
});

describe("a short list says how short it is", () => {
  const page = howPage(all, numbers, say);
  const text = plain(page.body);

  it("says how many toilets can light a street, and that this is not a map of the city", () => {
    const short = all.filter((c) => c.readable < SHORT_LIST);
    expect(short.map((c) => c.id)).toEqual(
      expect.arrayContaining(["bologna", "freiburg"]),
    );
    for (const c of short) {
      const row = plain(page.body.split(`id="list-${c.id}"`)[1]!.split("</details>")[0]!);
      expect(row, c.id).toContain(
        `This list has ${c.readable} toilets that can light a street`,
      );
      expect(row, c.id).toContain("It is not a map of the city.");
    }
    const freiburg = all.find((c) => c.id === "freiburg")!;
    expect(freiburg.readable).toBe(15);
    expect(text).toContain(
      "This list has 15 toilets that can light a street, and none of them is listed as open at 23:00",
    );
  });

  it("says nothing of the kind about a list with many", () => {
    const paris = plain(page.body.split('id="list-paris"')[1]!.split("</details>")[0]!);
    expect(paris).not.toContain("not a map of the city");
  });

  it("says it on the city's own page too, and only there for a short list", () => {
    const freiburg = cityPage("freiburg", listOf("freiburg"), "2026-12-30", say).body;
    expect(plain(freiburg)).toContain("This list has 15 toilets that can light a street");
    expect(
      plain(cityPage("paris", listOf("paris"), "2026-12-30", say).body),
    ).not.toContain("can light a street");
  });
});

describe("Hong Kong", () => {
  it("has a row like any city while its list is on the site", () => {
    const withIt = howPage(all, numbers, say);
    if (all.some((c) => c.id === "hongkong")) {
      expect(withIt.body).toContain('class="city" id="list-hongkong"');
      expect(plain(withIt.body)).not.toContain("Hong Kong is not on the map");
    }
  });

  it("has a sentence instead, with its source, while the city is switched off", () => {
    const without = howPage(
      all.filter((c) => c.id !== "hongkong"),
      numbers,
      say,
    );
    const text = plain(without.body);
    expect(rows(without.body)).toHaveLength(all.length - 1);
    expect(text).toContain("Hong Kong is not on the map");
    expect(text).toContain("indemnify the government");
    expect(text).toContain("December 2023");
    expect(text).toContain("CB(2)1125/2023(03)");
    expect(text).not.toMatch(/\b(is|are) open\b/);
  });
});

describe("figures", () => {
  it("are numerals on every page, in the words of /how and of a city", () => {
    const text = plain(howPage(all, numbers, say).body);
    expect(text).not.toMatch(/\b(Fifteen|Eleven|Twelve|Seventeen|Eighteen|Nineteen)\b/);
    for (const id of CITIES) {
      const city = plain(cityPage(id, listOf(id), "2026-12-30", say).body);
      expect(city).not.toMatch(/\b(fifteen|twelve|eleven)\b/i);
    }
  });

  it("are in feet and miles for a reader in the United States, in metres otherwise", () => {
    const metric = plain(howPage(all, numbers, speech("en", "")).body);
    expect(metric).toMatch(/80 m from the corner/);
    const york = plain(howPage(all, numbers, { ...speech("en", "newyork") }).body);
    expect(york).toMatch(/260 ft from the corner/);
  });
});
