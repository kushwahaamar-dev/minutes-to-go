import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allCities } from "../data/streets/switch.ts";
import { pages } from "../scripts/pages.ts";
import { cities } from "../scripts/site-files.ts";
import { languageLinks, SITE } from "../src/know/index.ts";
import { withLanguage } from "../src/words/choose.ts";
import { LANGUAGES } from "../src/words/languages.ts";

const lists = readdirSync(new URL("../lists/", import.meta.url))
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.slice(0, -5));

describe("the cities the site is built from", () => {
  const on = cities();

  it("are the ones that are switched on and have both files, and there are fourteen", () => {
    expect(on).toHaveLength(14);
    expect(on.map((c) => c.id).sort()).toEqual([...lists].sort());
    const off = Object.entries(allCities())
      .filter(([, c]) => c.off)
      .map(([id]) => id);
    expect(off).toEqual(["hongkong"]);
    for (const id of off) expect(on.map((c) => c.id)).not.toContain(id);
  });

  it("each have a page and a line in the sitemap, and nothing else has one", async () => {
    const all = await pages();
    // Each page is made once for every language that is offered, under the same path.
    const paths = all.filter((p) => p.lang === "en").map((p) => p.path);
    expect(all).toHaveLength(paths.length * LANGUAGES.length);
    for (const c of on) expect(paths).toContain(`/${c.slug}`);
    expect(paths).not.toContain("/hong-kong");
    expect(paths).toHaveLength(on.length + 3);
  });

  it("every page in every language has its own title, description, canonical address and a link to each language", async () => {
    const all = await pages();
    const english = new Map(all.filter((p) => p.lang === "en").map((p) => [p.path, p]));
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const p of all) {
      const at = `${p.lang} ${p.path}`;
      expect(p.content.title.trim().length, at).toBeGreaterThan(10);
      expect(p.content.description.trim().length, at).toBeGreaterThan(30);
      expect(titles.has(p.content.title), `${at}: title`).toBe(false);
      expect(descriptions.has(p.content.description), `${at}: description`).toBe(false);
      titles.add(p.content.title);
      descriptions.add(p.content.description);
      if (p.lang !== "en") {
        expect(p.content.title, at).not.toBe(english.get(p.path)!.content.title);
        expect(p.content.description, at).not.toBe(
          english.get(p.path)!.content.description,
        );
      }
      const links = languageLinks(p.path, p.lang, LANGUAGES).join("\n");
      expect(links, at).toContain(`rel="canonical" href="${SITE}${p.address}"`);
      for (const l of LANGUAGES)
        expect(links, at).toContain(
          `hreflang="${l}" href="${SITE}${withLanguage(l, p.path)}"`,
        );
      expect(links, at).toContain(
        `hreflang="x-default" href="${SITE}${p.path === "/" ? "/" : p.path}"`,
      );
      expect(
        p.others.map((o) => o.lang),
        at,
      ).toEqual([...LANGUAGES]);
    }
  });

  it("mark a good first picture by the figures: a long list and a lit share by day", () => {
    const first = new Map(on.map((c) => [c.id, c.first]));
    for (const id of ["newyork", "paris", "berlin", "sanfrancisco", "brisbane"])
      expect(first.get(id), id).toBe(true);
    for (const id of ["cologne", "freiburg", "wellington", "bologna"])
      expect(first.get(id), id).toBe(false);
  });
});
