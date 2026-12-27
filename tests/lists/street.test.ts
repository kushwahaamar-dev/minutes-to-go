import { describe, expect, test } from "vitest";
import { addressNames, withSecondStreets } from "../../data/lists/street.ts";
import type { Toilet } from "../../src/core/types.ts";
import { metresPerUnit } from "../../src/engine/geo.ts";
import { everyDay, hours, season, toilet } from "../helpers.ts";
import { ORIGIN, streetsOf, unproject } from "../town.ts";

const scale = metresPerUnit(ORIGIN[1]);
const at = (east: number, north: number): [number, number] => [
  Math.round(ORIGIN[0] + east / scale),
  Math.round(ORIGIN[1] - north / scale),
];

describe("an address and a street", () => {
  test("agree with and without a house number, an accent or a short form", () => {
    expect(addressNames("116 Quai de Jemmapes, 75010", "Quai de Jemmapes")).toBe(true);
    expect(
      addressNames(
        "35, cours G\u00e9n\u00e9ral Giraud, 69001",
        "Cours G\u00e9n\u00e9ral Giraud",
      ),
    ).toBe(true);
    expect(
      addressNames(
        "Eberbacher Str. 24 Mittelinsel hinter Binger Str.",
        "Eberbacher Stra\u00dfe",
      ),
    ).toBe(true);
    expect(
      addressNames("Schlei\u00dfheimerstra\u00dfe 520", "Schlei\u00dfheimer Stra\u00dfe"),
    ).toBe(true);
    expect(addressNames("34th Avenue and 64th Street Modular", "34th Avenue")).toBe(true);
    expect(addressNames("55 East 52nd Street POPS", "East 52nd Street")).toBe(true);
  });

  test("do not agree when the street is only mentioned, or is another one", () => {
    expect(
      addressNames("Eberbacher Str. 24 hinter Binger Str.", "Binger Stra\u00dfe"),
    ).toBe(false);
    expect(
      addressNames(
        "gg\u00fc. Untere Donaustra\u00dfe 9, unten am Donaukanal",
        "Untere Donaustra\u00dfe",
      ),
    ).toBe(false);
    expect(addressNames("12 Rue Lamarckienne", "Rue Lamarck")).toBe(false);
    expect(addressNames("", "Rue Lamarck")).toBe(false);
  });
});

describe("a toilet between two streets", () => {
  /** A path at y = 0 and a quay `apart` metres north of it. They meet `meet` metres to the west, if at all. */
  const town = (apart: number, meet: number | null) => {
    const joints = [at(0, 0), at(300, 0), at(0, apart), at(300, apart)];
    const line = (a: number, b: number) => ({
      a,
      b,
      kind: 0,
      pts: [joints[a]!, joints[b]!],
      metres:
        Math.hypot(joints[a]![0] - joints[b]![0], joints[a]![1] - joints[b]![1]) * scale,
    });
    const lines = [line(0, 1), line(2, 3), ...(meet === null ? [] : [line(0, 2)])];
    const streets = streetsOf(joints, lines, [], []);
    streets.names = ["", "Quai de Jemmapes"];
    streets.lines.name[1] = 1;
    return streets;
  };
  const wc = (east: number, north: number, extra: Partial<Toilet> = {}) => {
    const [lon, lat] = unproject(...at(east, north));
    return toilet(hours([season(everyDay(0, 24))]), {
      lon,
      lat,
      kind: "street",
      name: "116 Quai de Jemmapes",
      where: "116 Quai de Jemmapes, 75010",
      ...extra,
    });
  };
  const second = (streets: ReturnType<typeof town>, t: Toilet) =>
    withSecondStreets([t], streets)[0]!.alsoOn;

  test("is on the one its address names too, when they meet only a long way round", () => {
    expect(second(town(12, null), wc(150, 4))).toBe("Quai de Jemmapes");
    expect(second(town(12, 150), wc(150, 4))).toBe("Quai de Jemmapes");
  });

  test("needs no second street when the two meet close by", () => {
    expect(second(town(12, 20), wc(20, 4))).toBeUndefined();
  });

  test("needs none when the nearest is already the one in the address", () => {
    expect(second(town(12, null), wc(150, 8))).toBeUndefined();
  });

  test("gets none when the street is far, not named or behind a wall", () => {
    expect(second(town(25, null), wc(150, 2))).toBeUndefined();
    expect(
      second(town(12, null), wc(150, 4, { name: "Square", where: null })),
    ).toBeUndefined();
    expect(second(town(12, null), wc(150, 4, { kind: "station" }))).toBeUndefined();
    expect(second(town(12, null), wc(150, 4, { kind: "cemetery" }))).toBeUndefined();
  });

  test("loses an old second street that no longer holds", () => {
    expect(
      second(town(12, 20), wc(20, 4, { alsoOn: "Quai de Jemmapes" })),
    ).toBeUndefined();
  });
});
