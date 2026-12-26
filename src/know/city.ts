import type { CityList, Moment, Toilet } from "../core/types.ts";
import { addDays, dayNumber, holidayOn, state } from "../hours/index.ts";
import { weekday } from "../hours/dates.ts";
import { cityName } from "../words/en/cities.ts";
import { en } from "../words/en/index.ts";
import { formatFor } from "../words/format.ts";
import { esc } from "./html.ts";
import type { PageContent } from "./page.ts";

const WEDNESDAY = 2;

/** The first Wednesday after `today` that is not a public holiday in the city. */
export function nextWednesday(city: string, today: string): string {
  let date = addDays(today, 1);
  for (;;) {
    const day = dayNumber(date);
    if (weekday(day) === WEDNESDAY && holidayOn(city, day) === null) return date;
    date = addDays(date, 1);
  }
}

const listed = (list: CityList): Toilet[] =>
  list.toilets.filter((t) => t.from === "list" && !t.urinalOnly);

const countAt = (list: CityList, moment: Moment, wanted: "open" | "unsure") =>
  listed(list).filter((t) => state(t, moment, list) === wanted).length;

const dayName = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

/**
 * The page of one city, made when the site is built from the city's own list alone: the day by
 * hour, and the toilets listed as open at 23:00 on the next Wednesday, with address and hours.
 */
export function cityPage(cityId: string, list: CityList, today: string): PageContent {
  const k = en.know.city;
  const name = cityName(cityId);
  const f = formatFor("en", cityId);
  const date = nextWednesday(list.city, today);
  const day = dayName(date);
  const hours = Array.from({ length: 24 }, (_, hour) => {
    const moment = { date, minute: hour * 60 };
    return `<tr><th scope="row">${esc(f.time(hour * 60))}</th><td class="num">${f.number(countAt(list, moment, "open"))}</td><td class="num">${f.number(countAt(list, moment, "unsure"))}</td></tr>`;
  }).join("");
  const night = { date, minute: 23 * 60 };
  const late = listed(list)
    .filter((t) => state(t, night, list) === "open")
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
  const lateRows = late
    .map(
      (t) =>
        `<tr><th scope="row">${esc(t.name)}</th><td>${esc(t.where ?? "")}</td><td class="hours">${esc(t.hours.raw ?? "")}</td></tr>`,
    )
    .join("");
  return {
    title: k.title(name),
    description: k.description(name, f.number(late.length), f.time(23 * 60), day),
    body: `<h1>${esc(k.heading(name))}</h1>
<p>${esc(k.intro(name, list.list.owner, f.number(listed(list).length), day))}</p>
<p class="credit">${esc(list.list.credit)}</p>
<p><a href="/how#list-${esc(cityId)}">${esc(k.howLink)}</a></p>
<h2>${esc(k.byHour(day))}</h2>
<div class="scroll"><table><thead><tr><th scope="col">${esc(k.hour)}</th><th scope="col" class="num">${esc(k.listedAsOpen)}</th><th scope="col" class="num">${esc(k.hoursNotKnown)}</th></tr></thead><tbody>${hours}</tbody></table></div>
<h2>${esc(k.lateTitle(f.time(23 * 60), day))}</h2>
${
  late.length
    ? `<div class="scroll"><table class="late"><thead><tr><th scope="col">${esc(k.nameCol)}</th><th scope="col">${esc(k.whereCol)}</th><th scope="col">${esc(k.hoursCol)}</th></tr></thead><tbody>${lateRows}</tbody></table></div>`
    : `<p>${esc(k.none)}</p>`
}`,
  };
}
