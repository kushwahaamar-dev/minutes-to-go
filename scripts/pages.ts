import { EARLY } from "./early.ts";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import type { CityList, Lang } from "../src/core/types.ts";
import { readStreets } from "../src/city/index.ts";
import type { Numbers } from "../src/app/files.ts";
import {
  afterDarkPage,
  cityFacts,
  cityPage,
  homePage,
  howPage,
  languageLinks,
  NearStreets,
  referenceDay,
  robots,
  sitemap,
  SITE,
  type PageContent,
} from "../src/know/index.ts";
import { cssText } from "../src/look/index.ts";
import { withLanguage } from "../src/words/choose.ts";
import { LANGUAGES, loadWords } from "../src/words/languages.ts";
import { speech } from "../src/words/speech.ts";
import { cities as siteCities } from "./site-files.ts";

const ROOT = new URL("..", import.meta.url).pathname;
const TODAY = new Date().toISOString().slice(0, 10);
const PROSE = readFileSync(new URL("../src/know/prose.css", import.meta.url), "utf8");

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

interface City {
  id: string;
  slug: string;
}

function cities(): City[] {
  return siteCities().map(({ id, slug }) => ({ id, slug }));
}

/** A city's own files start downloading with the page, long before the script that asks for them runs (see scripts/early.ts). */
function preloads(path: string): string[] {
  const city = siteCities().find((c) => `/${c.slug}` === path);
  return city
    ? [`<script data-files="/${city.streets} /${city.list}">${EARLY}</script>`]
    : [];
}

/** One page in one language. `path` has no language in it: "/berlin", "/" for the home page. */
export interface Page {
  path: string;
  lang: Lang;
  /** Where it is served: "/de/berlin". */
  address: string;
  content: PageContent;
  /** The day its content last changed. */
  changed: string;
  /** The same page in every language there is, itself included. */
  others: { lang: Lang; path: string }[];
}

function head(page: Page, langs: readonly Lang[]): string {
  const share = `public/share${page.path === "/" ? "/home" : page.path}.png`;
  const picture = existsSync(join(ROOT, share))
    ? `<meta property="og:image" content="${SITE}/${share.slice("public/".length)}" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content="${esc(page.content.title)}" /><meta name="twitter:card" content="summary_large_image" />`
    : "";
  return [
    `<title>${esc(page.content.title)}</title>`,
    `<meta name="description" content="${esc(page.content.description)}" />`,
    `<meta property="og:title" content="${esc(page.content.title)}" />`,
    `<meta property="og:description" content="${esc(page.content.description)}" />`,
    `<meta property="og:type" content="website" />`,
    picture,
    // Without a script the empty frame would stand above the text for a whole screen.
    "<noscript><style>#app{display:none}</style></noscript>",
    ...languageLinks(page.path, page.lang, langs),
    ...preloads(page.path),
  ].join("\n    ");
}

/**
 * Every page the site has, in English and in each language that is offered: what it says without
 * a script, and the day its content last changed.
 */
export async function pages(langs: readonly Lang[] = LANGUAGES): Promise<Page[]> {
  await Promise.all(langs.map(loadWords));
  const known = cities();
  const list = (id: string): CityList =>
    JSON.parse(readFileSync(join(ROOT, `lists/${id}.json`), "utf8"));
  const numbers: Numbers = JSON.parse(
    readFileSync(join(ROOT, "docs/numbers.json"), "utf8"),
  );
  const lists = known.map((c) => ({ ...c, list: list(c.id) }));
  const date = numbers.days.wednesday!;
  if (referenceDay(TODAY) !== date)
    console.warn(
      `docs/numbers.json is for ${date} and the day for today's build is ${referenceDay(TODAY)}: run node scripts/numbers.ts`,
    );
  const near = new Map<string, NearStreets>();
  const nearOf = async (c: City): Promise<NearStreets | null> => {
    const file = siteCities().find((x) => x.id === c.id)?.streets;
    if (!file) return null;
    if (!near.has(c.id))
      near.set(
        c.id,
        new NearStreets(
          await readStreets(new Uint8Array(readFileSync(join(ROOT, "public", file)))),
        ),
      );
    return near.get(c.id)!;
  };
  const streets = new Map(
    await Promise.all(known.map(async (c) => [c.id, await nearOf(c)] as const)),
  );
  const latest = lists
    .map((c) => c.list.list.fetched)
    .sort()
    .at(-1)!;
  const kinds: { path: string; changed: string; content: (lang: Lang) => PageContent }[] =
    [
      { path: "/", changed: latest, content: (l) => homePage(known, speech(l, "")) },
      ...lists.map((c) => ({
        path: `/${c.slug}`,
        changed: c.list.list.fetched,
        content: (l: Lang) =>
          cityPage(c.id, c.list, date, speech(l, c.id), streets.get(c.id) ?? null),
      })),
      {
        path: "/after-dark",
        changed: latest,
        content: (l) => afterDarkPage(speech(l, "")),
      },
      {
        path: "/how",
        changed: latest,
        content: (l) => {
          const say = speech(l, "");
          const facts = lists.map((c) =>
            cityFacts(c.id, say.w.cities.name(c.id), c.list, numbers, TODAY),
          );
          return howPage(facts, numbers, say, { open: true });
        },
      },
    ];
  return kinds.flatMap((k) => {
    const others = langs.map((lang) => ({ lang, path: withLanguage(lang, k.path) }));
    return langs.map((lang) => ({
      path: k.path,
      lang,
      address: withLanguage(lang, k.path),
      content: k.content(lang),
      changed: k.changed,
      others,
    }));
  });
}

const HEAD = /<!--@head-->[\s\S]*?<!--\/@head-->/;
const BODY = /<!--@body-->[\s\S]*?<!--\/@body-->/;

/**
 * One index.html for each page and language, so that each has its own title, description,
 * preview and plain HTML. The page from index.html is the template; the home page's text is put
 * in first, and the others replace it when the bundle is written.
 */
export function pagesPlugin(langs: readonly Lang[] = LANGUAGES): Plugin {
  let made: Promise<Page[]> | null = null;
  const all = () => (made ??= pages(langs));
  const stamp = (html: string, p: Page) =>
    html
      .replace(/<html lang="\w+"/, `<html lang="${p.lang}"`)
      .replace(HEAD, () => `<!--@head-->${head(p, langs)}<!--/@head-->`)
      .replace(
        BODY,
        () =>
          `<!--@body--><noscript><p>${esc(speech(p.lang, "").w.app.noscript)}</p></noscript><main id="plain" class="prose">${p.content.body}</main><!--/@body-->`,
      );
  return {
    name: "pages",
    transformIndexHtml: {
      order: "pre",
      handler: async (html) =>
        stamp(
          html.replace("<!--@tokens-->", `<style>${cssText()}${PROSE}</style>`),
          (await all())[0]!,
        ),
    },
    generateBundle: {
      order: "post",
      async handler(_options, bundle) {
        const everything = await all();
        const index = bundle["index.html"];
        if (index?.type !== "asset") throw new Error("no index.html in the bundle");
        const template = String(index.source);
        // An address that is none of ours still opens the page, which then moves to a real one.
        this.emitFile({
          type: "asset",
          fileName: "404.html",
          source: stamp(template, everything[0]!),
        });
        for (const p of everything.slice(1))
          this.emitFile({
            type: "asset",
            fileName: `${p.address.slice(1)}/index.html`,
            source: stamp(template, p),
          });
        this.emitFile({
          type: "asset",
          fileName: "sitemap.xml",
          source: sitemap(
            everything.map((p) => ({
              path: p.address,
              changed: p.changed,
              ...(p.others.length > 1 && { alternates: p.others }),
            })),
          ),
        });
        this.emitFile({ type: "asset", fileName: "robots.txt", source: robots() });
      },
    },
  };
}
