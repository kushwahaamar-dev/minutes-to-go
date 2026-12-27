import type { Numbers } from "../app/files.ts";
import { PACE } from "../app/state.ts";
import { SAME_METRES, SNAP_METRES } from "../engine/network.ts";
import { DEAD_DAYS, STALE_DAYS } from "../hours/index.ts";
import type { Rules } from "../words/en/how.ts";
import { formatFor, type Format } from "../words/format.ts";
import type { Speech } from "../words/speech.ts";
import { drawing } from "./drawing.ts";
import { MIN_READABLE, SHORT_LIST, type CityFacts } from "./facts.ts";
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
const section = (
  titles: Record<string, string>,
  id: (typeof SECTIONS)[number],
  inner: string,
) => tag("section", tag("h2", esc(titles[id]!)) + inner, ` id="${id}"`);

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

/** Where the Parks Department says its restroom season runs from 1 April to 31 October. */
const NEW_YORK_SEASON =
  "https://www.nyc.gov/assets/operations/downloads/pdf/mmr2026/dpr_idf.pdf";

/** The 23:00 of the sentence about the night. */
const NIGHT = 23 * 60;

/** One city: a folded row with its name, entries, the count listed as open at 23:00 and the day the list was taken. Open, it has the source, licence, credit line and known faults. */
function city({ w, f }: Speech, c: CityFacts, wednesday: string, open: boolean): string {
  const h = w.how.lists;
  const known = h.known[c.id]?.(c, f) ?? [];
  const where = c.info.report
    ? `${esc(h.report)} ${link(c.info.report, c.info.report)}`
    : `${esc(h.noReport)} ${link(c.info.url, c.info.url)}`;
  const night = f.time(NIGHT);
  const cell = (cls: string, text: string) => tag("span", esc(text), ` class="${cls}"`);
  return tag(
    "details",
    tag(
      "summary",
      cell("name", c.name) +
        cell("entries", h.row.entries(f, c.listed)) +
        tag(
          "span",
          cell("late", h.row.late(f, c.openAt23, night)) +
            cell("taken", h.row.taken(f.date(c.info.fetched))),
          ' class="facts"',
        ),
    ) +
      tag(
        "div",
        tag(
          "p",
          `${link(c.info.url, c.info.title)}${esc(h.kept(c.info.owner))}${link(c.info.licenceUrl, c.info.licence)}.`,
        ) +
          p(h.credit(h.creditText(c.info.credit))) +
          p(h.taken(f.date(c.info.fetched), c.info.changed && f.date(c.info.changed))) +
          (c.ageDays > STALE_DAYS ? p(h.old(c.ageDays)) : "") +
          (c.readable < SHORT_LIST ? p(h.short(f, c.readable, c.openAt23, night)) : "") +
          p(h.counts(f, c, f.dayLong(wednesday), night, f.time(4 * 60))) +
          (known.length ? tag("h4", esc(h.wrongTitle)) + ul(known) : "") +
          tag("p", where),
        ' class="row"',
      ),
    ` class="city" id="list-${esc(c.id)}"${open ? " open" : ""}`,
  );
}

export interface HowOptions {
  /** Every city's row open. The page the build writes has no script to open them. */
  open?: boolean;
}

/**
 * The page "How we know", from the lists alone: every figure is counted from the lists and
 * docs/numbers.json.
 */
export function howPage(
  facts: CityFacts[],
  numbers: Numbers,
  say: Speech,
  options: HowOptions = {},
): PageContent {
  const { w, f } = say;
  const k = w.how;
  const collator = new Intl.Collator(f.locale);
  const cities = [...facts].sort((a, b) => collator.compare(a.name, b.name));
  const first = cities[0]!;
  const share = (n: number, of: number) => k.rules.share(n, of, f);
  const small = cities.filter((c) => c.readable < SHORT_LIST);
  const days = numbers.days as Record<"wednesday" | "saturday" | "sunday", string>;
  const section_ = (id: (typeof SECTIONS)[number], inner: string) =>
    section(k.sections, id, inner);
  const body = [
    tag("h1", esc(k.title)),
    p(k.intro(f.date(first.info.fetched))),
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
    section_(
      "rules",
      p(k.rules.lead) +
        tag("ol", k.rules.all.map((t) => tag("li", esc(t))).join("")) +
        tag("h3", esc(k.rules.shutTitle)) +
        p(k.rules.shut) +
        tag("h3", esc(k.rules.unknownTitle)) +
        p(k.rules.unknownLead) +
        ul(k.rules.unknown(RULES)) +
        tag(
          "p",
          `${esc(k.rules.newYork)} ${link(NEW_YORK_SEASON, k.rules.newYorkSource)}.`,
        ) +
        p(k.rules.dark) +
        tag("h3", esc(k.rules.tableTitle)) +
        table(
          k.rules.columns,
          cities.map((c) => [
            c.name,
            f.number(c.listed),
            f.number(c.out),
            f.number(c.could),
            share(c.readable, c.could),
          ]),
        ) +
        p(k.rules.caption(RULES, f)),
    ),
    section_(
      "walk",
      p(k.walk.pace(RULES, f, 10)) +
        p(k.walk.inTime) +
        p(k.walk.join(RULES)) +
        drawing(k.walk.figure, formatFor(say.lang, ""), RULES.pace) +
        tag("h3", esc(k.walk.leftOutTitle)) +
        ul(k.walk.leftOut) +
        p(k.walk.unjoined) +
        table(
          k.walk.distanceTable.columns,
          cities.map((c) => [
            c.name,
            f.date(c.streetsMade),
            k.walk.distanceTable.km(c.streetKm, f),
            f.number(c.unjoined),
          ]),
        ),
    ),
    section_(
      "lists",
      p(k.lists.intro) +
        cities.map((c) => city(say, c, days.wednesday, options.open ?? false)).join(""),
    ),
    section_(
      "night",
      p(k.night.lead) +
        k.night.method.map(p).join("") +
        tag("h3", esc(k.night.tableTitle)) +
        table(k.night.columns, verdictRows(cities, f)) +
        tag("h3", esc(k.night.nightTitle)) +
        table(
          k.night.nightColumns,
          cities.map((c) => [
            c.name,
            f.number(c.night.named),
            f.number(c.night.open),
            f.number(c.night.confirmed),
            f.number(c.night.contradicted),
            f.number(c.night.asked),
            f.number(c.night.other),
          ]),
        ) +
        p(k.night.nightCaption(f.dayLong(days.wednesday))) +
        ul(k.night.limits),
    ),
    section_("privacy", p(k.privacy.lead) + ul(k.privacy.items)),
    section_("wrong", p(k.wrong.text)),
    section_(
      "numbers",
      p(
        k.numbers.text(
          f.dayLong(days.wednesday),
          f.dayLong(days.saturday),
          f.dayLong(days.sunday),
        ),
      ) + tag("p", tag("a", esc(k.numbers.link), ' href="/numbers.json"')),
    ),
    section_(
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
    section_(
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
        (small.length
          ? p(
              k.missing.small(
                small.map((c) => `${c.name} (${f.number(c.readable)})`).join(", "),
                f.number(SHORT_LIST),
              ),
            )
          : "") +
        tag("h3", esc(k.missing.leftTitle)) +
        p(k.missing.leftDate) +
        ul(k.missing.left) +
        tag("h3", esc(k.missing.letterTitle)) +
        p(k.missing.letterNote) +
        tag("div", k.missing.letter.map(p).join(""), ' class="letter"'),
    ),
  ].join("\n");
  return {
    title: w.know.how.title,
    description: w.know.how.description,
    body,
  };
}
