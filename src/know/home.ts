import { cityName } from "../words/en/cities.ts";
import { en } from "../words/en/index.ts";
import { esc } from "./html.ts";
import type { PageContent } from "./page.ts";

export function homePage(cities: { slug: string; id: string }[]): PageContent {
  const k = en.know.home;
  const links = cities
    .map((c) => `<li><a href="/${c.slug}">${esc(cityName(c.id))}</a></li>`)
    .join("");
  return {
    title: k.title,
    description: k.description,
    body: `<h1>${esc(k.heading)}</h1><p>${esc(k.text)}</p><h2>${esc(k.cities)}</h2><ul>${links}</ul>`,
  };
}

export function afterDarkPage(): PageContent {
  const k = en.know.afterDark;
  return {
    title: k.title,
    description: k.description,
    body: `<h1>${esc(k.heading)}</h1><p>${esc(k.text)}</p>`,
  };
}
