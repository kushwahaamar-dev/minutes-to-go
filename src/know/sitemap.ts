import type { Lang } from "../core/types.ts";
import { withLanguage } from "../words/choose.ts";
import { esc } from "./html.ts";

/** Where the site lives. */
export const SITE = "https://minutes-to-go.vercel.app";

/** A page in every language that has it: the address of each, English first. */
export interface Alternate {
  lang: Lang;
  path: string;
}

/**
 * The links in the head that say which address is the page's own and where its other languages
 * are. Every page has one canonical address, and with more than one language each page names all
 * of them, itself included, with English as the default.
 */
export function languageLinks(
  path: string,
  lang: Lang,
  langs: readonly Lang[],
): string[] {
  const own = `<link rel="canonical" href="${esc(SITE + withLanguage(lang, path))}" />`;
  if (langs.length < 2) return [own];
  const alternate = (hreflang: string, l: Lang) =>
    `<link rel="alternate" hreflang="${hreflang}" href="${esc(SITE + withLanguage(l, path))}" />`;
  return [
    own,
    ...langs.map((l) => alternate(l, l)),
    alternate("x-default", langs.includes("en") ? "en" : langs[0]!),
  ];
}

/** Every page with the day its content last changed, and where its other languages are. */
export function sitemap(
  pages: { path: string; changed: string; alternates?: Alternate[] }[],
): string {
  const urls = pages
    .map((p) => {
      const others = (p.alternates ?? [])
        .map(
          (a) =>
            `<xhtml:link rel="alternate" hreflang="${a.lang}" href="${esc(SITE + a.path)}"/>`,
        )
        .join("");
      return `<url><loc>${esc(SITE + p.path)}</loc><lastmod>${esc(p.changed)}</lastmod>${others}</url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
}

export const robots = (): string =>
  `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`;
