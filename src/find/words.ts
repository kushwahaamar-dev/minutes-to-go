/** Words that stand for the same thing, once accents and case are gone. */
const SAME = new Map(
  Object.entries({
    street: "st",
    saint: "st",
    sankt: "st",
    sainte: "st",
    ste: "st",
    avenue: "ave",
    av: "ave",
    boulevard: "bd",
    blvd: "bd",
    bvd: "bd",
    boul: "bd",
    bld: "bd",
    place: "pl",
    platz: "pl",
    road: "rd",
    drive: "dr",
    west: "w",
    east: "e",
    north: "n",
    south: "s",
    square: "sq",
    terrace: "ter",
    highway: "hwy",
    parkway: "pkwy",
    court: "ct",
    lane: "ln",
    center: "ctr",
    centre: "ctr",
    mount: "mt",
    fort: "ft",
    plaza: "plz",
    faubourg: "fg",
    fbg: "fg",
    bahnhof: "bhf",
    hauptbahnhof: "hbf",
    passage: "pass",
    impasse: "imp",
    first: "1",
    second: "2",
    third: "3",
    fourth: "4",
    fifth: "5",
    sixth: "6",
    seventh: "7",
    eighth: "8",
    ninth: "9",
    tenth: "10",
    eleventh: "11",
    twelfth: "12",
  }),
);

/** The short forms of the words that begin with `typed`: "squar" is on its way to "sq". */
export function shortFormsOf(typed: string): string[] {
  if (typed.length < 3) return [];
  const out = new Set<string>();
  for (const [long, short] of SAME)
    if (long !== typed && long.startsWith(typed) && !/^\d/.test(short)) out.add(short);
  return [...out];
}

/** Joining words that never decide a match. */
export const SMALL = new Set([
  "de",
  "la",
  "le",
  "les",
  "du",
  "des",
  "the",
  "of",
  "and",
  "am",
  "an",
  "der",
  "die",
  "das",
  "von",
  "zum",
  "zur",
]);

const ORDINAL = /^(\d+)(?:st|nd|rd|th|er|ere|re|e|eme|nde|te|ten)?$/;
const ASCII = /^[\x00-\x7f]*$/;
const PLAIN = new Map([
  ["\u00df", "ss"],
  ["\u00e6", "ae"],
  ["\u0153", "oe"],
  ["\u00f8", "o"],
  ["\u0142", "l"],
  ["\u0111", "d"],
]);

/** Lower case, no accents, "72nd" as "72", "St." as "st", "Friedrichstra\u00dfe" as "friedrichstr". */
export function words(text: string): string[] {
  let flat = text.toLowerCase();
  const ascii = ASCII.test(flat);
  if (!ascii)
    flat = flat
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replace(/[\u00df\u00e6\u0153\u00f8\u0142\u0111]/g, (c) => PLAIN.get(c)!);
  if (flat.includes("&")) flat = flat.replace(/&/g, " and ");
  const out: string[] = [];
  for (let word of flat.split(ascii ? /[^a-z0-9]+/ : /[^\p{L}\p{N}]+/u)) {
    if (word === "") continue;
    if (word.charCodeAt(0) <= 57) {
      const number = ORDINAL.exec(word);
      if (number) word = String(Number(number[1]));
    } else if (word.length > 5) {
      word = word.replace(/strasse$/, "str").replace(/platz$/, "pl");
    }
    out.push(SAME.get(word) ?? word);
  }
  return out;
}

/** True when `a` can become `b` by at most `max` edits, a swap of neighbours counting as one. */
export function near(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  let before = Array.from({ length: b.length + 1 }, (_, j) => j);
  let older: number[] = [];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      let d = Math.min(
        before[j]! + 1,
        row[j - 1]! + 1,
        before[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d = Math.min(d, older[j - 2]! + 1);
      row.push(d);
      best = Math.min(best, d);
    }
    if (best > max) return false;
    older = before;
    before = row;
  }
  return before[b.length]! <= max;
}

/** How many slips in spelling a word of this length is forgiven. */
export const slips = (length: number) => (length >= 8 ? 2 : length >= 4 ? 1 : 0);
