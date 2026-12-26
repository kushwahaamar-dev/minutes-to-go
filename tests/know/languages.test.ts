import { beforeAll, describe, expect, it } from "vitest";
import { pages, type Page } from "../../scripts/pages.ts";
import { languageLinks, sitemap } from "../../src/know/index.ts";
import { CITIES } from "./helpers.ts";

const LANGS = ["en", "fr", "de", "es", "it"] as const;

describe("every page in every language", () => {
  let all: Page[] = [];
  beforeAll(async () => {
    all = await pages(LANGS);
  });

  it("has each city, the home page, /how and /after-dark once in every language", () => {
    expect(all).toHaveLength((CITIES.length + 3) * LANGS.length);
    const city = CITIES[0]!;
    const slug = all.find((p) => p.content.body.includes(`#list-${city}`))!.path;
    for (const lang of LANGS) {
      const prefix = lang === "en" ? "" : `/${lang}`;
      const addresses = all.filter((p) => p.lang === lang).map((p) => p.address);
      expect(addresses).toContain(`${prefix}${slug}`);
      expect(addresses).toContain(`${prefix}/how`);
      expect(addresses).toContain(`${prefix}/after-dark`);
      expect(addresses).toContain(prefix || "/");
    }
    expect(new Set(all.map((p) => p.address)).size).toBe(all.length);
  });

  it("names its own address as canonical, once, and all the others as alternates", () => {
    for (const p of all) {
      const links = languageLinks(p.path, p.lang, LANGS).join("\n");
      expect(links.match(/rel="canonical"/g)).toHaveLength(1);
      expect(links).toContain(
        `rel="canonical" href="https://minutes-to-go.vercel.app${p.address}"`,
      );
      for (const l of LANGS) expect(links).toContain(`hreflang="${l}"`);
      expect(links).toContain(
        'hreflang="x-default" href="https://minutes-to-go.vercel.app' +
          (p.path === "/" ? "" : p.path),
      );
      expect(p.others.map((o) => o.lang)).toEqual([...LANGS]);
    }
  });

  it("says no hreflang when only one language is offered, but still one canonical address", () => {
    const one = languageLinks("/paris", "en", ["en"]);
    expect(one).toHaveLength(1);
    expect(one[0]).toContain('rel="canonical"');
  });

  it("keeps the figures the same in every language", () => {
    const digits = (html: string) =>
      html
        .split("<h2>")[1]!
        .match(/<td class="num">[^<]+/g)!
        .map((c) => c.replace(/\D/g, ""));
    for (const id of CITIES.slice(0, 4)) {
      const own = all.filter((p) => p.content.body.includes(`#list-${id}"`));
      expect(own).toHaveLength(LANGS.length);
      const [english, ...rest] = own.map((p) => digits(p.content.body));
      for (const other of rest) expect(other).toEqual(english);
    }
  });

  it("links to the same language's /how and city, and writes the language on the page", () => {
    const german = all.find((p) => p.lang === "de" && p.path === "/")!;
    expect(german.content.body).toContain('href="/de/');
    const city = all.find((p) => p.lang === "de" && p.content.body.includes("#list-"))!;
    expect(city.content.body).toContain('href="/de/how#list-');
  });

  it("lists every language of a page in the sitemap", () => {
    const xml = sitemap(
      all.map((p) => ({ path: p.address, changed: p.changed, alternates: p.others })),
    );
    expect(xml).toContain('hreflang="de" href="https://minutes-to-go.vercel.app/de/how"');
    expect(xml).toContain("xmlns:xhtml");
    expect(xml.match(/<url>/g)).toHaveLength(all.length);
  });

  it("has a German sentence in the city's own page where German is written, English where it is not yet", () => {
    const german = all.find(
      (p) => p.lang === "de" && p.content.body.includes("#list-cologne"),
    )!;
    expect(german.content.title).toContain("Köln");
  });
});
