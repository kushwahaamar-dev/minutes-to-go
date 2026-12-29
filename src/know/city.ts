import type { CityList, Moment, Toilet } from "../core/types.ts";
import { addDays, CITIES, dayNumber, holidayOn, state } from "../hours/index.ts";
import { weekday } from "../hours/dates.ts";
import { tongueOf } from "../corner/tongue.ts";
import { withLanguage } from "../words/choose.ts";
import type { Speech } from "../words/speech.ts";
import { kindLine } from "../corner/kind.ts";
import { accountAt, hoursWeCanRead, SHORT_LIST } from "./facts.ts";
import { kindsSentence } from "./kinds.ts";
import type { NearStreets } from "./near.ts";
import { esc } from "./html.ts";
import type { PageContent } from "./page.ts";

const WEDNESDAY = 2;

/**
 * The one day every table and every figure of the site that is not the reader's own day is for:
 * the first day of that weekday after `today` that is a public holiday in none of the cities.
 * It is worked out from the day the site is built. The default weekday is Wednesday.
 */
export function referenceDay(today: string, wanted = WEDNESDAY): string {
  let date = addDays(today, 1);
  for (;;) {
    const day = dayNumber(date);
    if (
      weekday(day) === wanted &&
      Object.keys(CITIES).every((c) => holidayOn(c, day) === null)
    )
      return date;
    date = addDays(date, 1);
  }
}

const listed = (list: CityList): Toilet[] =>
  list.toilets.filter((t) => t.from === "list" && !t.urinalOnly);

const countAt = (list: CityList, moment: Moment, wanted: "open" | "unsure") =>
  listed(list).filter((t) => state(t, moment, list) === wanted).length;

/**
 * The page of one city, made when the site is built from the city's own list alone: the day by
 * hour, and the toilets listed as open at 23:00 on the reference day, with kind of place, address
 * and hours. `near` names the street beside an entry whose list gives no address.
 */
export function cityPage(
  cityId: string,
  list: CityList,
  date: string,
  { lang, w, f }: Speech,
  near: NearStreets | null = null,
): PageContent {
  const k = w.know.city;
  const name = w.cities.name(cityId);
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
  const places = late.map((t) => {
    const street = t.where ? null : (near?.of(t.lon, t.lat) ?? null);
    return (
      t.where ??
      (street ? k.near(street) : k.position(t.lat.toFixed(4), t.lon.toFixed(4)))
    );
  });
  const twins = (i: number) =>
    late.filter((t, j) => t.name === late[i]!.name && places[j] === places[i]).length > 1;
  const lateRows = late
    .map((t, i) => {
      const heading = t.name || kindLine(w.toilet, t);
      const where = twins(i)
        ? `${places[i]}, ${k.position(t.lat.toFixed(4), t.lon.toFixed(4))}`
        : places[i]!;
      // Berlin's list names each toilet by its street, so the place column would only repeat the name.
      return `<tr><th scope="row"${own}>${esc(heading)}</th><td>${esc(kindLine(w.toilet, t))}</td><td>${esc(where === heading ? "" : where)}</td><td class="hours"${own}>${esc(t.hours.raw ?? "")}</td></tr>`;
    })
    .join("");
  const { could, readable } = hoursWeCanRead(list);
  const account = accountAt(list, date, night.minute);
  const kinds = kindsSentence(f, w, late);
  return {
    title: k.title(name),
    description: k.description(name, f.number(late.length), f.time(23 * 60), day),
    body: `<h1>${esc(k.heading(name))}</h1>
<p>${esc(k.intro(name, list.list.owner, f.number(listed(list).length), day))}</p>
<p>${esc(k.today(day))}</p>
${readable < SHORT_LIST ? `<p>${esc(w.how.lists.short(f, readable, late.length, f.time(23 * 60)))}</p>\n` : ""}<p class="credit">${esc(w.how.lists.creditText(list.list.credit))}</p>
<p><a href="${esc(withLanguage(lang, "/how"))}#list-${esc(cityId)}">${esc(k.howLink)}</a></p>
<p class="mute">${esc(k.hoursRead(f.number(readable), f.number(could), f.percent(could ? readable / could : 0)))}</p>
<h2>${esc(k.byHour(day))}</h2>
<div class="scroll"><table><thead><tr><th scope="col">${esc(k.hour)}</th><th scope="col" class="num">${esc(k.listedAsOpen)}</th><th scope="col" class="num">${esc(k.hoursNotKnown)}</th></tr></thead><tbody>${hours}</tbody></table></div>
<h2>${esc(k.lateTitle(f.time(23 * 60), day))}</h2>
<p>${esc(k.account(f, account, f.time(23 * 60)))}</p>
${kinds ? `<p>${esc(kinds)}</p>` : ""}
${
  late.length
    ? `<div class="scroll"><table class="late"><thead><tr><th scope="col">${esc(k.nameCol)}</th><th scope="col">${esc(k.kindCol)}</th><th scope="col">${esc(k.whereCol)}</th><th scope="col">${esc(k.hoursCol)}</th></tr></thead><tbody>${lateRows}</tbody></table></div>`
    : `<p>${esc(k.none)}</p>`
}`,
  };
}
