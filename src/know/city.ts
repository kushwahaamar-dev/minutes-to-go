import type { CityList, Moment, Toilet } from "../core/types.ts";
import { addDays, dayNumber, holidayOn, state } from "../hours/index.ts";
import { weekday } from "../hours/dates.ts";
import { tongueOf } from "../corner/tongue.ts";
import { withLanguage } from "../words/choose.ts";
import type { Speech } from "../words/speech.ts";
import { SHORT_LIST } from "./facts.ts";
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

/**
 * The page of one city, made when the site is built from the city's own list alone: the day by
 * hour, and the toilets listed as open at 23:00 on the next Wednesday, with address and hours.
 */
export function cityPage(
  cityId: string,
  list: CityList,
  today: string,
  { lang, w, f }: Speech,
): PageContent {
  const k = w.know.city;
  const name = w.cities.name(cityId);
  const date = nextWednesday(list.city, today);
  const day = f.dayLong(date);
  const night = { date, minute: 23 * 60 };
  const hours = Array.from({ length: 24 }, (_, hour) => {
    const moment = { date, minute: hour * 60 };
    return `<tr><th scope="row">${esc(f.time(hour * 60))}</th><td class="num">${f.number(countAt(list, moment, "open"))}</td><td class="num">${f.number(countAt(list, moment, "unsure"))}</td></tr>`;
  }).join("");
  const tongue = tongueOf(cityId);
  /** Names of toilets and addresses are in the city's own language, whatever the page is in. */
  const own = tongue ? ` lang="${tongue}"` : "";
  const late = listed(list)
    .filter((t) => state(t, night, list) === "open")
    .sort((a, b) => a.name.localeCompare(b.name, f.locale));
  const lateRows = late
    .map(
      (t) =>
        `<tr><th scope="row"${own}>${esc(t.name)}</th><td${own}>${esc(t.where ?? "")}</td><td class="hours"${own}>${esc(t.hours.raw ?? "")}</td></tr>`,
    )
    .join("");
  const lights = listed(list).filter(
    (t) => t.working && t.access === "public" && t.hours.read === "read",
  ).length;
  return {
    title: k.title(name),
    description: k.description(name, f.number(late.length), f.time(23 * 60), day),
    body: `<h1>${esc(k.heading(name))}</h1>
<p>${esc(k.intro(name, list.list.owner, f.number(listed(list).length), day))}</p>
${lights < SHORT_LIST ? `<p>${esc(w.how.lists.short(f, lights, late.length, f.time(23 * 60)))}</p>\n` : ""}<p class="credit">${esc(list.list.credit)}</p>
<p><a href="${esc(withLanguage(lang, "/how"))}#list-${esc(cityId)}">${esc(k.howLink)}</a></p>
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
