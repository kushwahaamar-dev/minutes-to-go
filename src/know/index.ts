import type { CityList, Moment, Toilet } from "../core/types.ts";
import { state } from "../hours/index.ts";
import { cityName } from "../words/en/cities.ts";
import { en } from "../words/en/index.ts";
import { formatFor } from "../words/format.ts";

/** What a page says in plain HTML before any script runs, and how it is described to search and to link previews. */
export interface PageContent {
  title: string;
  description: string;
  /** HTML for inside `<main>`. */
  body: string;
}

const esc = (s: string) =>
  s.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!,
  );

const listed = (list: CityList): Toilet[] =>
  list.toilets.filter((t) => t.from === "list" && !t.urinalOnly);

const openAt = (list: CityList, moment: Moment): Toilet[] =>
  listed(list).filter((t) => state(t, moment, list) === "open");

/**
 * The page of one city, made when the site is built from the city's own list.
 * `date` is an ordinary weekday. This is where the person on "know" writes the real content.
 */
export function cityPage(cityId: string, list: CityList, date: string): PageContent {
  const k = en.know.city;
  const name = cityName(cityId);
  const f = formatFor("en", cityId);
  const rows = Array.from({ length: 24 }, (_, hour) => {
    const n = openAt(list, { date, minute: hour * 60 }).length;
    return `<tr><th scope="row">${esc(f.time(hour * 60))}</th><td>${f.number(n)}</td></tr>`;
  }).join("");
  const late = openAt(list, { date, minute: 23 * 60 });
  const lateRows = late
    .map(
      (t) =>
        `<tr><td>${esc(t.name)}</td><td>${esc(t.where ?? "")}</td><td>${esc(t.hours.raw ?? "")}</td></tr>`,
    )
    .join("");
  return {
    title: k.title(name),
    description: k.description(name),
    body: `<h1>${esc(k.heading(name))}</h1>
<p>${esc(k.intro(name, list.list.owner, listed(list).length, f))}</p>
<h2>${esc(k.byHour)}</h2>
<table><thead><tr><th>${esc(k.hour)}</th><th>${esc(k.listedAsOpen)}</th></tr></thead><tbody>${rows}</tbody></table>
<h2>${esc(k.lateTitle(f.time(23 * 60)))}</h2>
${
  late.length
    ? `<table><thead><tr><th>${esc(k.nameCol)}</th><th>${esc(k.whereCol)}</th><th>${esc(k.hoursCol)}</th></tr></thead><tbody>${lateRows}</tbody></table>`
    : `<p>${esc(k.none)}</p>`
}`,
  };
}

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

export function howPage(): PageContent {
  const k = en.know.how;
  return {
    title: k.title,
    description: k.description,
    body: `<h1>${esc(k.heading)}</h1><p>${esc(k.text)}</p>`,
  };
}
