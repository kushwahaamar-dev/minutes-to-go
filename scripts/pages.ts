import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import type { CityList } from "../src/core/types.ts";
import {
  afterDarkPage,
  cityPage,
  homePage,
  howPage,
  type PageContent,
} from "../src/know/index.ts";
import { cssText } from "../src/look/index.ts";
import { cities as siteCities } from "./site-files.ts";
import { en } from "../src/words/en/index.ts";

const ROOT = new URL("..", import.meta.url).pathname;
/** An ordinary Wednesday, none a public holiday in any city: the day the pages describe. */
const WEEKDAY = "2026-12-23";

/** Link previews need absolute addresses. The working address until the real one is chosen. */
const SITE = "https://minutes-to-go.vercel.app";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

interface City {
  id: string;
  slug: string;
}

function cities(): City[] {
  const all: Record<string, { slug: string }> = JSON.parse(
    readFileSync(join(ROOT, "data/streets/cities.json"), "utf8"),
  );
  return Object.entries(all)
    .filter(([id]) => existsSync(join(ROOT, `lists/${id}.json`)))
    .map(([id, { slug }]) => ({ id, slug }));
}

/** A city's own files start downloading with the page, long before the script that asks for them runs. */
function preloads(path: string): string[] {
  const city = siteCities().find((c) => `/${c.slug}` === path);
  return city
    ? [city.streets, city.list].map(
        (href) => `<link rel="preload" href="/${href}" as="fetch" crossorigin />`,
      )
    : [];
}

function head(page: PageContent, path: string): string {
  const picture = existsSync(join(ROOT, `public/share${path || "/home"}.png`))
    ? `<meta property="og:image" content="${SITE}/share${path || "/home"}.png" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content="${esc(page.title)}" /><meta name="twitter:card" content="summary_large_image" />`
    : "";
  return [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.description)}" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.description)}" />`,
    `<meta property="og:type" content="website" />`,
    picture,
    ...preloads(path),
  ].join("\n    ");
}

/** Every page the site has: its path, and what it says without a script. */
export function pages(): { path: string; content: PageContent }[] {
  const known = cities();
  const list = (id: string): CityList =>
    JSON.parse(readFileSync(join(ROOT, `lists/${id}.json`), "utf8"));
  return [
    { path: "", content: homePage(known) },
    ...known.map((c) => ({
      path: `/${c.slug}`,
      content: cityPage(c.id, list(c.id), WEEKDAY),
    })),
    { path: "/after-dark", content: afterDarkPage() },
    { path: "/how", content: howPage() },
  ];
}

const HEAD = /<!--@head-->[\s\S]*?<!--\/@head-->/;
const BODY = /<!--@body-->[\s\S]*?<!--\/@body-->/;

/**
 * One index.html for each page, so that each has its own title, description, preview and plain
 * HTML. The page from index.html is the template; the home page's text is put in first, and the
 * others replace it when the bundle is written.
 */
export function pagesPlugin(): Plugin {
  const all = pages();
  const stamp = (html: string, p: (typeof all)[number]) =>
    html
      .replace(HEAD, () => `<!--@head-->${head(p.content, p.path)}<!--/@head-->`)
      .replace(
        BODY,
        () =>
          `<!--@body--><noscript><p>${esc(en.app.noscript)}</p></noscript><main id="plain">${p.content.body}</main><!--/@body-->`,
      );
  return {
    name: "pages",
    transformIndexHtml: {
      order: "pre",
      handler: (html) =>
        stamp(html.replace("<!--@tokens-->", `<style>${cssText()}</style>`), all[0]!),
    },
    generateBundle: {
      order: "post",
      handler(_options, bundle) {
        const index = bundle["index.html"];
        if (index?.type !== "asset") throw new Error("no index.html in the bundle");
        const template = String(index.source);
        // An address that is none of ours still opens the page, which then moves to a real one.
        this.emitFile({
          type: "asset",
          fileName: "404.html",
          source: stamp(template, all[0]!),
        });
        for (const p of all.slice(1))
          this.emitFile({
            type: "asset",
            fileName: `${p.path.slice(1)}/index.html`,
            source: stamp(template, p),
          });
      },
    },
  };
}
