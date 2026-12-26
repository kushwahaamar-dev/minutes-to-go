import type { Numbers } from "../app/files.ts";
import { PACE } from "../app/state.ts";
import { SAME_METRES, SNAP_METRES } from "../engine/network.ts";
import { DEAD_DAYS, STALE_DAYS } from "../hours/index.ts";
import { en } from "../words/en/index.ts";
import type { Rules } from "../words/en/how.ts";
import { formatFor, type Format } from "../words/format.ts";
import { drawing } from "./drawing.ts";
import { MIN_READABLE, type CityFacts } from "./facts.ts";
import { esc, link } from "./html.ts";
import type { PageContent } from "./page.ts";

const RULES: Rules = {
  staleDays: STALE_DAYS,
  deadDays: DEAD_DAYS,
  minReadable: MIN_READABLE,
  pace: PACE.normal,
  slowPace: PACE.slow,
  snapMetres: SNAP_METRES,
  sameMetres: SAME_METRES,
};

const SECTIONS = [
  "rules",
  "walk",
  "lists",
  "night",
  "privacy",
  "wrong",
  "numbers",
  "credits",
  "missing",
] as const;

const tag = (name: string, inner: string, attrs = "") =>
  `<${name}${attrs}>${inner}</${name}>`;
const p = (text: string) => tag("p", esc(text));
const ul = (items: string[]) => tag("ul", items.map((t) => tag("li", esc(t))).join(""));
const table = (head: string[], rows: string[][], caption?: string) =>
  tag(
    "div",
    tag(
      "table",
      `${caption ? tag("caption", esc(caption)) : ""}<thead><tr>${head
        .map((h, i) => tag("th", esc(h), i ? ' scope="col" class="num"' : ' scope="col"'))
        .join("")}</tr></thead><tbody>${rows
        .map(
          (r) =>
            `<tr>${r
              .map((c, i) =>
                i ? tag("td", esc(c), ' class="num"') : tag("th", esc(c), ' scope="row"'),
              )
              .join("")}</tr>`,
        )
        .join("")}</tbody>`,
    ),
    ' class="scroll"',
  );
const section = (id: (typeof SECTIONS)[number], inner: string) =>
  tag("section", tag("h2", esc(en.how.sections[id])) + inner, ` id="${id}"`);

/** "Wed 23 Dec" style date, English, for the date of a list. */
const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

const shortDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

const verdictRows = (cities: CityFacts[], f: Format) =>
  cities
    .filter((c) => c.checks.confirmed + c.checks.contradicted + c.checks.nothing > 0)
    .map((c) => [
      c.name,
      f.number(c.checks.confirmed + c.checks.contradicted + c.checks.nothing),
      f.number(c.checks.confirmed),
      f.number(c.checks.contradicted),
      f.number(c.checks.nothing),
    ]);

function city(c: CityFacts, f: Format, wednesday: string): string {
  const h = en.how.lists;
  const known = h.known[c.id]?.(c, f) ?? [];
  const where = c.info.report
    ? `${esc(h.report)} ${link(c.info.report, c.info.report)}`
    : `${esc(h.noReport)} ${link(c.info.url, c.info.url)}`;
  return tag(
    "div",
    tag("h3", esc(c.name)) +
      tag(
        "p",
        `${link(c.info.url, c.info.title)}${esc(h.kept(c.info.owner))}${link(c.info.licenceUrl, c.info.licence)}.`,
      ) +
      p(h.credit(c.info.credit)) +
      p(h.taken(longDate(c.info.fetched), c.info.changed && longDate(c.info.changed))) +
      (c.ageDays > STALE_DAYS ? p(h.old(c.ageDays)) : "") +
      p(h.counts(f, c, longDate(wednesday))) +
      (known.length ? tag("h4", esc(h.wrongTitle)) + ul(known) : "") +
      tag("p", where),
    ` class="city" id="list-${esc(c.id)}"`,
  );
}

/**
 * The page "How we know", from the lists alone: every figure is counted from the lists and
 * docs/numbers.json.
 */
export function howPage(cities: CityFacts[], numbers: Numbers): PageContent {
  const k = en.how;
  const f = formatFor("en", "paris");
  const first = cities[0]!;
  const share = (n: number, of: number) => k.rules.share(n, of, f);
  const days = numbers.days as Record<"wednesday" | "saturday" | "sunday", string>;
  const body = [
    tag("h1", esc(k.title)),
    p(k.intro(longDate(first.info.fetched))),
    tag(
      "nav",
      tag("h2", esc(k.contents), ' class="visually-hidden"') +
        tag(
          "ul",
          SECTIONS.map((id) =>
            tag("li", tag("a", esc(k.sections[id]), ` href="#${id}"`)),
          ).join(""),
        ),
      ' aria-label="' + esc(k.contents) + '" class="contents"',
    ),
    section(
      "rules",
      p(k.rules.lead) +
        tag("ol", k.rules.all.map((t) => tag("li", esc(t))).join("")) +
        tag("h3", esc(k.rules.shutTitle)) +
        p(k.rules.shut) +
        tag("h3", esc(k.rules.unknownTitle)) +
        p(k.rules.unknownLead) +
        ul(k.rules.unknown(RULES)) +
        p(k.rules.newYork) +
        p(k.rules.dark) +
        tag("h3", esc(k.rules.tableTitle)) +
        table(
          k.rules.columns,
          cities.map((c) => [
            c.name,
            f.number(c.listed),
            f.number(c.out),
            f.number(c.working),
            share(c.readable, c.working),
            share(c.unknown, c.working),
          ]),
        ) +
        p(k.rules.caption(RULES, f)),
    ),
    section(
      "walk",
      p(k.walk.pace(RULES, f, 10)) +
        p(k.walk.inTime) +
        p(k.walk.join(RULES)) +
        drawing(k.walk.figure, f, RULES.pace) +
        tag("h3", esc(k.walk.leftOutTitle)) +
        ul(k.walk.leftOut) +
        p(k.walk.unjoined) +
        table(
          k.walk.distanceTable.columns,
          cities.map((c) => [
            c.name,
            shortDate(c.streetsMade),
            k.walk.distanceTable.km(c.streetKm, f),
            f.number(c.unjoined),
          ]),
        ),
    ),
    section(
      "lists",
      p(k.lists.intro) + cities.map((c) => city(c, f, days.wednesday)).join(""),
    ),
    section(
      "night",
      p(k.night.lead) +
        k.night.method.map(p).join("") +
        tag("h3", esc(k.night.tableTitle)) +
        table(k.night.columns, verdictRows(cities, f)) +
        tag("h3", esc(k.night.nightTitle)) +
        table(
          k.night.nightColumns,
          cities.map((c) => [c.name, f.number(c.openAt23), f.number(c.openAt4)]),
        ) +
        p(k.night.nightCaption(longDate(days.wednesday))) +
        ul(k.night.limits),
    ),
    section("privacy", p(k.privacy.lead) + ul(k.privacy.items)),
    section("wrong", p(k.wrong.text)),
    section(
      "numbers",
      p(
        k.numbers.text(
          longDate(days.wednesday),
          longDate(days.saturday),
          longDate(days.sunday),
        ),
      ) + tag("p", tag("a", esc(k.numbers.link), ' href="/numbers.json"')),
    ),
    section(
      "credits",
      tag(
        "p",
        `${esc(k.credits.osm)} ${link("https://www.openstreetmap.org/copyright", "openstreetmap.org/copyright")}`,
      ) +
        p(k.credits.fonts) +
        p(k.credits.code) +
        tag(
          "p",
          `${esc(k.credits.madeBy)} ${link(k.credits.authorUrl, k.credits.author)}`,
          ' class="made"',
        ),
    ),
    section(
      "missing",
      p(k.missing.lead) +
        tag(
          "ul",
          k.missing
            .needs(RULES, f)
            .map((t) => tag("li", esc(t)))
            .join(""),
        ) +
        p(k.missing.none) +
        tag("h3", esc(k.missing.leftTitle)) +
        p(k.missing.leftDate) +
        ul(k.missing.left) +
        tag("h3", esc(k.missing.letterTitle)) +
        p(k.missing.letterNote) +
        tag("div", k.missing.letter.map(p).join(""), ' class="letter"'),
    ),
  ].join("\n");
  return {
    title: en.know.how.title,
    description: en.know.how.description,
    body,
  };
}
