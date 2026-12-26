import { describe, expect, it } from "vitest";
import { createIndex, indexFor } from "../../src/find/search.ts";
import { words } from "../../src/find/words.ts";
import type { Spot } from "../../src/core/types.ts";
import { busyFactor } from "../busy.ts";
import { realCity } from "../real.ts";

const spot = (
  text: string,
  kind: Spot["kind"],
  area: string | null = null,
  x = 0,
): Spot => ({
  text,
  kind,
  area,
  x,
  y: 0,
});

describe("words", () => {
  it("drops accents, case and punctuation", () => {
    expect(words("Boulevard de Sébastopol")).toEqual(["bd", "de", "sebastopol"]);
    expect(words("St. Mark's  Place")).toEqual(["st", "mark", "s", "pl"]);
  });

  it("reads ordinals, short forms and German endings", () => {
    expect(words("W 72nd St")).toEqual(["w", "72", "st"]);
    expect(words("West 72nd Street")).toEqual(["w", "72", "st"]);
    expect(words("11e arrondissement")).toEqual(["11", "arrondissement"]);
    expect(words("Friedrichstraße")).toEqual(["friedrichstr"]);
    expect(words("Friedrichstr.")).toEqual(["friedrichstr"]);
    expect(words("Alexanderplatz")).toEqual(words("alexanderpl"));
    expect(words("Fifth Avenue")).toEqual(words("5th Ave"));
  });

  it("does not trip on names that are words of the language", () => {
    expect(words("constructor __proto__ toString")).toEqual([
      "constructor",
      "proto",
      "tostring",
    ]);
  });
});

describe("search on a few places", () => {
  const index = createIndex([
    spot("Times Square–42nd Street", "station", "Midtown"),
    spot("Times Square", "square", "Manhattan"),
    spot("Times Square Plaza Hotel", "sight", "Midtown"),
    spot("Broadway", "street", "Harlem"),
    spot("Broadway", "street", "Brooklyn"),
    spot("Broadway", "street", "Brooklyn"),
    spot("Boulevard de Sébastopol", "street", "Les Halles"),
  ]);

  it("finds places by words in any order, with short forms and slips", () => {
    expect(index.search("square times")[0]?.spot.text).toBe("Times Square");
    expect(index.search("bd sebastopol")[0]?.spot.text).toBe("Boulevard de Sébastopol");
    expect(index.search("SEBASTAPOL")[0]?.spot.text).toBe("Boulevard de Sébastopol");
    expect(index.search("brodway")[0]?.spot.text).toBe("Broadway");
    expect(index.search("times squar")).not.toHaveLength(0);
  });

  it("leaves out a place that only looks like what was typed when others are spelled right", () => {
    const small = createIndex([
      spot("Alexanderplatz", "station"),
      spot("Alexander", "sight"),
    ]);
    expect(small.search("alexanderplatz").map((r) => r.spot.text)).toEqual([
      "Alexanderplatz",
    ]);
  });

  it("puts a station before a street of the same name, and tells equal names apart", () => {
    const found = createIndex([
      spot("Union Square West", "street", "Gramercy"),
      spot("Union Square", "station", "Midtown"),
      spot("Union Square", "square", "Midtown"),
    ]).search("union square");
    expect(found.map((r) => r.spot.kind)).toEqual(["station", "square", "street"]);
    const broadways = index.search("broadway");
    expect(broadways.map((r) => r.area).sort()).toEqual(["Brooklyn", "Harlem"]);
  });

  it("asks for at least two letters and ignores joining words alone", () => {
    expect(index.search("t")).toEqual([]);
    expect(index.search("de la")).toEqual([]);
    expect(index.search("   ")).toEqual([]);
  });

  it("takes the area of the nearest quarter for a place that has none", () => {
    const found = createIndex(
      [spot("Rue Neuve", "street", null, 100)],
      [
        { text: "Far", x: 5000, y: 0, kind: "quarter", rank: 3 },
        { text: "Near", x: 120, y: 0, kind: "quarter", rank: 3 },
      ],
    ).search("rue neuve");
    expect(found[0]?.area).toBe("Near");
  });
});

describe("search on real cities", () => {
  it("finds W 72 St in New York, which the city file does not list as a street place", async () => {
    const city = (await realCity("newyork"))!;
    const spotsNamed = city.streets.spots.filter((s) => s.text === "West 72nd Street");
    expect(spotsNamed).toHaveLength(0);
    const index = indexFor(city.streets);
    for (const typed of [
      "W 72 St",
      "west 72nd",
      "72nd street west",
      "W 72ND ST",
      "w 72 stre",
    ])
      expect(index.search(typed)[0]?.spot.text, typed).toBe("West 72nd Street");
  });

  it("puts stations and well-known places before streets in New York", async () => {
    const index = indexFor((await realCity("newyork"))!.streets);
    expect(index.search("grand central")[0]?.spot.kind).toBe("station");
    expect(index.search("times sq")[0]?.spot.text).toBe("Times Square");
    expect(index.search("central park")[0]?.spot.kind).toBe("park");
    expect(index.search("penn station")[0]?.spot.kind).toBe("station");
  });

  it("tells Broadway apart by area", async () => {
    const found = indexFor((await realCity("newyork"))!.streets).search("broadway");
    const areas = found.filter((r) => r.spot.kind === "street").map((r) => r.area);
    expect(new Set(areas).size).toBe(areas.length);
    expect(areas.every((a) => a !== null)).toBe(true);
  });

  it("is forgiving in Paris and Berlin", async () => {
    const paris = indexFor((await realCity("paris"))!.streets);
    expect(paris.search("bd sebastopol")[0]?.spot.text).toBe("Boulevard de Sébastopol");
    expect(paris.search("Rue Rambuteau")[0]?.spot.text).toBe("Rue Rambuteau");
    expect(paris.search("gare du nord")[0]?.spot.kind).toBe("station");
    expect(paris.search("pl republique")[0]?.spot.text).toBe("Place de la République");
    const berlin = indexFor((await realCity("berlin"))!.streets);
    expect(berlin.search("friedrichstr")[0]?.spot.text).toBe("Friedrichstraße");
    expect(berlin.search("alexanderplatz")[0]?.spot.text).toBe("Alexanderplatz");
    expect(berlin.search("kurfurstendamm")[0]?.spot.text).toBe("Kurfürstendamm");
  });

  it("answers in a few milliseconds in New York", async () => {
    const index = indexFor((await realCity("newyork"))!.streets);
    const typed = [
      "b",
      "br",
      "bro",
      "broad",
      "broadway",
      "w 72",
      "w 72 st",
      "st",
      "ave",
      "park",
    ];
    for (const q of typed) index.search(q);
    // The best of fifteen, and a limit that grows with how busy the machine is, so that a busy
    // machine does not decide but a search ten times slower still fails.
    const busy = busyFactor();
    const best = typed.map((q) =>
      Math.min(
        ...Array.from({ length: 15 }, () => {
          const from = performance.now();
          index.search(q);
          return performance.now() - from;
        }),
      ),
    );
    // A phone is several times slower than this machine; 50 ms there is about 8 ms here.
    expect(Math.max(...best)).toBeLessThan(8 * Math.max(busy, busyFactor()));
  });
});
