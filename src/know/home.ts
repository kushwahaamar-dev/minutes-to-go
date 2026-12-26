import { withLanguage } from "../words/choose.ts";
import type { Speech } from "../words/speech.ts";
import { esc } from "./html.ts";
import type { PageContent } from "./page.ts";

export function homePage(
  cities: { slug: string; id: string }[],
  { lang, w }: Speech,
): PageContent {
  const k = w.know.home;
  const links = cities
    .map((c) => ({ href: withLanguage(lang, `/${c.slug}`), name: w.cities.name(c.id) }))
    .sort((a, b) => a.name.localeCompare(b.name, lang))
    .map((c) => `<li><a href="${esc(c.href)}">${esc(c.name)}</a></li>`)
    .join("");
  return {
    title: k.title,
    description: k.description,
    body: `<h1>${esc(k.heading)}</h1><p>${esc(k.text)}</p><h2>${esc(k.cities)}</h2><ul>${links}</ul>`,
  };
}

export function afterDarkPage({ w }: Speech): PageContent {
  const k = w.know.afterDark;
  return {
    title: k.title,
    description: k.description,
    body: `<h1>${esc(k.heading)}</h1><p>${esc(k.text)}</p>`,
  };
}
