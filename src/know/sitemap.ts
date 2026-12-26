import { esc } from "./html.ts";

/** Where the site lives. */
export const SITE = "https://minutes-to-go.vercel.app";

/** Every page with the day its content last changed. */
export function sitemap(pages: { path: string; changed: string }[]): string {
  const urls = pages
    .map(
      (p) =>
        `<url><loc>${esc(SITE + p.path)}</loc><lastmod>${esc(p.changed)}</lastmod></url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export const robots = (): string =>
  `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`;
