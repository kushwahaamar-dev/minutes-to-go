import type { Format } from "../format.ts";
import type { CityFacts } from "../../know/facts.ts";

/** Figures that come from the code or from the lists are passed in; none is typed here. */
export interface Rules {
  staleDays: number;
  deadDays: number;
  minReadable: number;
  pace: number;
  slowPace: number;
  snapMetres: number;
  sameMetres: number;
}

/** The one sentence that says what a city needs. The table and the end of the page both use it. */
const rule = (r: Rules, f: Format) =>
  `A city is taken only when at least ${f.number(Math.round(r.minReadable * 100))} percent of the toilets on its list that work, that the list does not mark as for customers or as a place where you ask, and that are more than a urinal have hours we can read.`;

export const how = {
  title: "How we know",
  loading: "Loading the lists.",
  intro: (date: string) =>
    `This page says how the map decides what to light, how a walk is measured, where each city's list comes from and what is known to be wrong with it. Every figure on it is counted from the lists when the site is built, or in your browser when the lists have loaded. The lists were taken on ${date}.`,
  contents: "On this page",
  sections: {
    rules: "What listed as open means",
    walk: "How the walk is measured",
    lists: "The lists, one by one",
    night: "The night, checked",
    privacy: "What the page does with your position",
    wrong: "Telling a city that an entry is wrong",
    numbers: "The numbers as a file",
    credits: "Credits and licences",
    missing: "Your city is not here",
  },
  rules: {
    lead: "The map reports what a list says and nothing more. A toilet is listed as open at a given minute when all of these hold:",
    all: [
      "It is on the city's own list, and not only on OpenStreetMap.",
      "The list does not call it closed or out of order.",
      "The list does not say that it is for customers only or that you have to ask. Where the list says nothing about who may use it, we count it and the card says that the list does not say. Some of these toilets are in places that serve customers, such as petrol stations, snack bars and sports venues. They are on the city's own list, so they stay in the figure, and the card says what kind of place each one is.",
      "It is not a urinal only.",
      "The hours on the list, for that date and that minute, include it.",
      "No second source that we checked says otherwise.",
    ],
    shutTitle: "Listed as shut, and listed as out of order",
    shut: "A toilet is listed as shut when its hours are readable and leave that minute out. It is listed as out of order when the list calls it closed or out of order. Neither lights a street.",
    unknownTitle: "Hours not known",
    unknownLead:
      "A toilet is drawn as hours not known when the list does not settle the matter. That is the case when:",
    unknown: (r: Rules) => [
      "The list gives no hours for it.",
      "The list gives hours in words we cannot read. We count these in the table below.",
      "The list says it is a café, a front desk or another place where you ask, or a toilet for customers.",
      "It is on OpenStreetMap and not on the city's list.",
      "The date is a public holiday in that city. Toilets the list gives around the clock stay listed as open, and so do those whose list says what holidays do. Everything else is hours not known.",
      `The list is more than ${r.staleDays} days old on that date, counted from the day we last read it and not from the owner's last change. After ${r.deadDays} days nothing is lit and every toilet is hours not known.`,
      "A filter is on (step-free, free or changing table) and the list does not say. A toilet the list says does not have it drops out of the count.",
    ],
    newYork:
      'One New York rule needs its own sentence. The Parks list gives most restrooms as "8am-4pm, Open later seasonally" and names no months. The Parks Department\'s indicator definitions in the Mayor\'s Management Report count restrooms in service "from April 1st to October 31st", and the Parks pages say no more than "open later seasonally". So from 1 April to 31 October we treat the hours outside 8am to 4pm as hours not known, and from 1 November to 31 March as listed as shut. The months are ours, taken from that report.',
    newYorkSource: "The Parks Department's indicator definitions",
    dark: "The dark part of the map means that nothing is listed as open within the minutes you chose. It does not mean there is no toilet there. Urinals are on the lists too, and they are never counted.",
    tableTitle: "What each list holds",
    columns: [
      "City",
      "Entries",
      "Out of order",
      "Could light a street",
      "Hours we can read",
    ],
    rule,
    caption: (r: Rules, f: Format) =>
      `Urinal-only entries are left out of every column. "Out of order" counts entries the list calls closed or out of order. "Could light a street" counts the working entries that the list does not mark as for customers or as a place where you ask: partner cafés and customers-only toilets are not among them. "Hours we can read" is the share of those entries whose hours we can read. ${rule(r, f)}`,
    share: (n: number, of: number, f: Format) => f.percent(of > 0 ? n / of : 0),
  },
  walk: {
    pace: (r: Rules, f: Format, minutes: number) =>
      `A walk is measured along the streets and paths of OpenStreetMap, at ${f.number(r.pace)} metres a second, or ${f.number(r.slowPace)} when you choose a slow walk. A walk of ${f.number(minutes)} minutes is ${f.number(Math.round(minutes * 60 * r.pace))} metres, or ${f.number(Math.round(minutes * 60 * r.slowPace))} metres slowly. The same pace is used for everybody.`,
    join: (r: Rules) =>
      `A toilet is joined to the nearest street within ${r.snapMetres} metres, never across water and never across a road nobody may walk along, such as a motorway. Where its address names another street that runs almost as near, it is joined to that one too. The walk from the door to that street counts. A toilet from OpenStreetMap within ${r.sameMetres} metres of a listed one is taken to be the same toilet.`,
    inTime:
      "The clock runs while you walk. A street is lit only when the toilet stays listed as open until you get there. In the last minutes before closing time the lit streets draw in towards the door.",
    leftOutTitle: "What the walk leaves out",
    leftOut: [
      "Traffic lights and waiting at crossings.",
      "Queues at the door.",
      "Stairs and slopes. Steps that OpenStreetMap has mapped are used, and no time is added for them.",
      "The street behind a toilet. From a street beside it that its address does not name, the way shown can be longer than the real one.",
      "Whether the way itself is step-free. The step-free filter is about the toilet, as the list describes it. The walk then avoids steps that OpenStreetMap knows about. It knows nothing of kerbs, steep slopes or a lift that is out of service, so a toilet with no step can have a way to it that does.",
      "Weather, the time of day on the street, and whether a street feels safe.",
    ],
    unjoined:
      "Some listed toilets could not be joined to a street you can walk. They are on the lists and in the counts, and they never light a street.",
    figure: {
      label: "A corner, a toilet, and a street that ends between them",
      corner: "Your corner",
      toilet: "Listed as open",
      end: "The street ends",
      block: "Buildings",
      minutes: (n: number, f: Format) =>
        n === 1 ? "1 minute" : `${f.number(n)} minutes`,
      line: "Straight line",
      route: "The walk",
      caption: (straight: string, walk: string, straightMin: string, walkMin: string) =>
        `In a straight line the toilet is ${straight} from the corner, about ${straightMin}. The street the corner is on stops before it gets there, so the walk goes back to the last cross street, up, and along: ${walk}, about ${walkMin}. The map uses the walk. This is why a toilet that looks near can leave your street dark.`,
    },
    distanceTable: {
      columns: [
        "City",
        "OpenStreetMap extract of",
        "Street length",
        "Listed toilets no street joins",
      ],
      km: (km: number, f: Format) => `${f.number(km)} km`,
    },
  },
  lists: {
    intro:
      "Each list is kept by the city or by whoever runs its toilets. We reduce each list to one format: we read its hours, merge entries that sit at the same spot, and mark one closed when the list's own note says so. We add no toilet and change no hour. The lists are fetched again every night, and a file is rewritten only when something in it changed. Each city is one row. Open it to see the source, the licence, the credit line and what is known to be wrong.",
    /** The folded row of a city: its name, then these three. */
    row: {
      entries: (f: Format, n: number) =>
        `${f.number(n)} ${f.plural(n, { one: "entry", other: "entries" })}`,
      late: (f: Format, n: number, time: string) =>
        `${f.number(n)} listed as open at ${time}`,
      taken: (date: string) => `Taken ${date}`,
    },
    /** For a list that has few toilets that can light a street. It says how many, and never calls that a map of the city. */
    short: (f: Format, n: number, atNight: number, time: string) =>
      `This list has ${f.number(n)} ${f.plural(n, { one: "toilet that can", other: "toilets that can" })} light a street${
        atNight === 0
          ? `, and none of them is listed as open at ${time}`
          : `, and ${f.number(atNight)} of them ${atNight === 1 ? "is" : "are"} listed as open at ${time}`
      }. What the map shows here is those toilets and the streets around them. It is not a map of the city.`,
    kept: (owner: string) => `, kept by ${owner}. Licence: `,
    /** The credit line as the licence words it. A language may translate the sentences we added to it, never the rest. */
    creditText: (text: string) => text,
    credit: (text: string) => `Credit line: ${text}`,
    taken: (fetched: string, changed: string | null) =>
      changed
        ? `We took it on ${fetched}. The owner last changed it on ${changed}.`
        : `We took it on ${fetched}. The list carries no date of change, so we cannot show that the owner changed it in the last year.`,
    old: (days: number) =>
      `This list is ${days.toLocaleString("en")} days old at the time of reading.`,
    counts: (f: Format, c: CityFacts, day: string, late: string, early: string) =>
      `${f.number(c.listed)} entries. For ${day} it lists ${f.number(c.openAt23)} as open at ${late} and ${f.number(c.openAt4)} at ${early}.`,
    wrongTitle: "Known to be wrong or missing",
    report: "Tell the owner that an entry is wrong:",
    noReport:
      "We found no address that reaches whoever keeps this list. The page of the list itself:",
    known: {
      newyork: (c: CityFacts, f: Format) => [
        `${f.number(c.contradictedLibraries)} public library branches print their Tuesday and Thursday hours as "10:00 pm - 7:00 pm" where 10:00 am was meant. We opened every one of those pages: they close between 6 and 8 pm on a Wednesday. Our reader refuses such a range and each of these is marked as contradicted.`,
        "Hudson River Park gives Pier 45 and the Chelsea Waterside toilets shorter hours on its own page than the city's list does.",
        "Most Parks restrooms read \"8am-4pm, Open later seasonally\". No page other than the city's own says they are shut after four in winter. Bryant Park's own page gives later hours, so the list is wrong there.",
        "Grand Central Terminal and Moynihan Train Hall have public restrooms that this list does not carry with hours.",
        "Tennis and golf venues are customer venues. A stranger may be asked to pay or may be turned away.",
        'A restroom the list marks "Seasonal" and gives plain hours for is counted as hours not known, because the list names a season and never says when it is.',
      ],
      paris: () => [
        'In a sample of entries, 2 carry a placeholder range: "00h00 - 01h00" and "06h00 - 06h02".',
        "No sanisette could be checked one by one, because nobody else writes about a single one.",
      ],
      berlin: () => [
        "The city's own file says some 24-hour toilets close in hard frost. The list has no field for that, so they stay listed as open.",
      ],
      vienna: () => [
        'A toilet at the Donauinsel is listed around the clock, and the city\'s own record marks it "Wintersperre" in a column we do not read.',
        "The attended toilet at Stephansplatz is listed around the clock. Wiener Linien says the attended hours end earlier, and that at night only an accessible cabin with a Euro key stays in use.",
        'The list marks many toilets "Wintersperre" and gives no months. The city\'s toilet service says the closure runs from about November to the end of February (MA 48, quoted by meinbezirk.at on 6 January 2026). We list those toilets as shut from December to February, as open from June to August, and as hours not known in the months between.',
      ],
      munich: () => [
        "The operator refused 24-hour opening of the toilets in the central U-Bahn stations. A council report gives their hours as 6 am to midnight, and does not name the ones we sampled.",
        "The list gives the men's and the women's rooms of one place as separate rows. We count them as one toilet when their position, hours and price are the same, so the list has more rows than the map has toilets.",
      ],
      lyon: () => [
        "Place Guichard is listed from 6 am to 2 am. The tourist office gives 6 am to 10 pm.",
      ],
      cologne: () => [
        "The owner's newest change in this list is from 27 November 2025. The list is served live, so we read that as nothing having changed since, and the age rule counts from the day we took it.",
      ],
      hongkong: () => [
        'Every entry with hours says "24 hours". The department told the Legislative Council in December 2023 that its public toilets are in use 24 hours a day and free of charge. The list has no price, so "free" rests on that paper.',
        "Many entries were last edited years ago. The department runs the toilets and publishes the register itself, so an unchanged entry still counts, and the date is shown with the toilet.",
        "No public holidays are set for Hong Kong, because every entry with hours says 24 hours.",
      ],
    } as Record<string, (c: CityFacts, f: Format) => string[]>,
  },
  night: {
    lead: "A street lit at 23:00 rests on one line of a list. On 26 December 2026 we looked for a second source for the toilets that the lists give as open late.",
    method: [
      "In New York we looked at every entry listed as open at 23:00 or at 04:00 on a Wednesday in December, and at a sample of Parks restrooms listed 8 am to 4 pm. In the other cities we drew 25 entries at random from the active ones, with a fixed seed, so the draw can be repeated. Vienna's file of verdicts holds 22 entries and not 25. We have no record of what became of the other three, so the table counts 22.",
      "A second source is a page written by whoever runs the toilet, or by the place that gives the hours in which a visitor can get to it: the park trust, the terminal, the council that runs the street toilets. A directory of places, a page about the shop next door and a page that says nothing about the toilet do not count, whatever hours the station or the venue gives. We wrote down the address, the date and a few words.",
      "A verdict is confirmed when such a page gives hours that include the moment. It is contradicted when it says the toilet is shut then, or that the entry is not what the list says. It is nothing found when there is no such page, or the pages disagree. A tourist office or a place directory that disagrees with a list is not a second source, and where it does, we say so under known faults.",
      "OpenStreetMap was not used as a second source. Toilet maps that copy the city's open data were not counted either.",
    ],
    tableTitle: "What came out",
    columns: ["City", "Entries checked", "Confirmed", "Contradicted", "Nothing found"],
    nightTitle: "Listed as open late",
    nightColumns: [
      "City",
      "Entries whose hours include 23:00",
      "Shown as listed as open",
      "Of those, confirmed by a second source",
      "Set aside: a second source contradicts them",
      "Set aside: the list says to ask, or customers only",
      "Set aside: another reason",
    ],
    nightCaption: (date: string) =>
      `For ${date}. In each row the second column is the sum of the third, the fifth, the sixth and the seventh. The fourth is part of the third. The figures come from the lists as the page is built.`,
    limits: [
      "Nobody went to a door. A verdict says what a page said on 26 December.",
      "Many venues have special hours between 24 December and 1 January. A page for those days was used only when it showed an ordinary Wednesday.",
      "For most sampled entries nothing was found. A sentence that a toilet in Paris, Berlin, Vienna, Munich or Lyon is listed as open at night rests on the list alone.",
    ],
  },
  privacy: {
    lead: "This site is static files. No server takes anything from you. This is what the page does with where you are:",
    items: [
      "It asks the browser for your position only when you press the button for it, and the browser asks you first.",
      "It turns the position into a corner of the map inside your browser. If you are outside the city, it says so and does nothing else.",
      "It does not send the position anywhere. After the page has loaded, it asks only for the street file and the list of a city when you change city, and for the lists and numbers.json on this page and on After dark. Everybody gets the same files. The page's content security policy allows connections to this site only.",
      "It sets no cookies and has no accounts and no analytics. The browser saves a copy of the site's own files, and of the cities and lists you have looked at, so that the page opens without a network. None of it is about you.",
      "This device remembers the city you used last, with its minutes and the filters, in the browser's own storage, so that the page opens on them and can sit on a home screen. It never keeps a position, a corner or an hour, and nothing is sent. The menu has a button that forgets them, and a private window keeps nothing.",
      "The corner you choose, by tapping, by searching or by position, is written into the address after the #, together with the minutes, the hour and the filters. Browsers do not send what comes after the #. A link you copy carries that corner with it, so send the link only if you are content to send that place.",
      "The pictures you can save show the city, the hour and the count. They never show a position.",
    ],
  },
  wrong: {
    text: "Every toilet on the map has a link to the page where its owner takes reports. Where we found none, the link is to the page of the list itself, and the card says so. The owner of each list is named above. This site takes no reports and keeps none. When you write, give the name of the toilet, the day and time, and what you saw.",
  },
  numbers: {
    text: (wednesday: string, saturday: string, sunday: string) =>
      `The counts and shares on this site are in one file, for ${wednesday}, ${saturday} and ${sunday}, hour by hour, with and without the step-free filter. It is made from the same files the site serves. Every table on this site that is not your own day uses the Wednesday: the next one after the site is built that is a public holiday in none of the cities.`,
    link: "numbers.json",
  },
  credits: {
    osm: "Streets, water, parks and names come from OpenStreetMap, © OpenStreetMap contributors, under the Open Database Licence.",
    fonts:
      "The typefaces are Newsreader and Schibsted Grotesk, both under the SIL Open Font Licence.",
    code: "The code is under the MIT licence. The street files are under the Open Database Licence. Each list keeps its owner's licence, given in its section above.",
    madeBy: "Made by",
    author: "Amar Kushwaha",
    authorUrl: "https://amarkushwaha.com",
  },
  missing: {
    lead: "A city is taken when all of these hold:",
    needs: (r: Rules, f: Format) => [
      "Its own list covers the whole city.",
      rule(r, f),
      "Its licence allows reuse.",
      "It was changed in the last year, or it is a register kept live.",
      "It is kept by the city or by whoever runs the toilets, and not by volunteers.",
    ],
    none: "There is no mode for everywhere else. Without a list, there is no city.",
    /** What was really done with lists that do not cover a whole city. */
    small: (items: string, most: string) =>
      `The first of these rules is not met by every list we took. ${items} are short lists, with fewer than ${most} toilets that can light a street (the number stands in brackets). We took them for the toilets they do list, and each says in its row and on its page that it is not a map of the city. On the map, only those toilets and the streets around them are drawn.`,
    leftTitle: "Cities that were looked at and left out",
    leftDate: "As of 26 December 2026:",
    left: [
      "London: hours we can read for 638 of 1,919 working entries, 33 percent. Edinburgh and York came from the same source, with hours for about a quarter.",
      "Amsterdam: the city's terms allow reuse and the register is live, but only 21 of the 43 entries that could light a street have hours we can read, 49 percent.",
      'Edmonton: 79 of 135 entries that could light a street have hours we can read, 58.5 percent, because an entry whose list says "Hours may vary" is not read. The city\'s own map view still says "Accurate as of March 22, 2018".',
      "Ottawa: 76 of 186 entries that could light a street have hours we can read, 40.9 percent. The park buildings are marked as seasonal with no month.",
      "Toronto: the list says each day which washrooms are closed for the season, but only 66 of its 221 working entries, 29.9 percent, give hours. It may pass in spring.",
      "The Hague: the record carries no licence.",
      'Canberra: the licence is not confirmed, and 106 of 229 entries say "during sport bookings/reserve hours", which leaves about 54 percent readable.',
      "Melbourne, Helsinki, Adelaide, Barcelona and Taipei: the lists have no opening hours.",
      "Seoul: the newest entry in the national file is from 2020, so it is not kept up.",
      "Sydney: the only copy we could reach carries no licence.",
      "Zurich and Hamburg: the servers did not answer, so the lists were not read.",
    ],
    letterTitle: "A text to send to a council",
    letterNote: "Click the text to select all of it.",
    letter: [
      "Subject: Public toilets as open data",
      "Dear colleagues,",
      "Minutes to go is a free map that shows, hour by hour, which streets are within a few minutes' walk of a public toilet. It can only use lists that a city publishes itself.",
      "Please publish the city's public toilets as an open data file with one row for each toilet: its name, address and position, whether it is working, who may use it, and its opening hours for each day of the week, including nights and public holidays. Please add a licence that allows reuse and the date of the last change, and keep the file up to date.",
      "Thank you.",
    ],
  },
};
