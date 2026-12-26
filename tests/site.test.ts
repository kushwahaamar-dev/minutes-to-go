import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allCities } from "../data/streets/switch.ts";
import { pages } from "../scripts/pages.ts";
import { cities } from "../scripts/site-files.ts";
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

  it("mark a good first picture by the figures: a long list and a lit share by day", () => {
    const first = new Map(on.map((c) => [c.id, c.first]));
    for (const id of ["newyork", "paris", "berlin", "sanfrancisco", "brisbane"])
      expect(first.get(id), id).toBe(true);
    for (const id of ["cologne", "freiburg", "wellington", "bologna"])
      expect(first.get(id), id).toBe(false);
  });
});
