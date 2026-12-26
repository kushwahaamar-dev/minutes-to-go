import { describe, expect, it } from "vitest";
import { readAddress, writeAddress } from "../../src/app/address.ts";
import { WORLD } from "../../src/core/types.ts";
import type { CityInfo } from "../../src/app/state.ts";

const city = (id: string, slug: string): CityInfo => ({
  id,
  slug,
  name: id,
  streets: "",
  list: "",
  lat: 0,
  lon: 0,
});
const cities = [city("newyork", "new-york"), city("paris", "paris")];
const today = () => "2026-12-23";
const read = (path: string, hash = "") => readAddress(path, hash, cities, today);

describe("reading an address", () => {
  it("takes the city from the path", () => {
    expect(read("/new-york")).toEqual({ page: "map", city: "newyork" });
    expect(read("/paris/")).toEqual({ page: "map", city: "paris" });
    expect(read("/PARIS")).toEqual({ page: "map", city: "paris" });
  });

  it("knows the other pages", () => {
    expect(read("/after-dark")).toEqual({ page: "after-dark", city: null });
    expect(read("/how", "#m=5").page).toBe("how");
  });

  it("leaves the city open on / and on a city that does not exist", () => {
    expect(read("/").city).toBeNull();
    expect(read("/atlantis").city).toBeNull();
    expect(read("/%E0%A4%A").city).toBeNull();
    expect(read("/" + "a".repeat(100_000)).city).toBeNull();
  });

  it("takes everything else from after the #", () => {
    const a = read(
      "/paris",
      "#m=5&slow=1&stepfree=1&free=1&baby=1&d=2026-12-25&t=23:15&at=1000,2000",
    );
    expect(a).toEqual({
      page: "map",
      city: "paris",
      minutes: 5,
      pace: 0.8,
      stepFree: true,
      free: true,
      baby: true,
      date: "2026-12-25",
      minute: 23 * 60 + 15,
      corner: { x: 1000, y: 2000 },
    });
  });

  it("ignores minutes that are not offered", () => {
    expect(read("/paris", "#m=7").minutes).toBeUndefined();
    expect(read("/paris", "#m=10abc").minutes).toBeUndefined();
    expect(read("/paris", "#m=1e1").minutes).toBeUndefined();
  });

  it("ignores dates outside the two weeks and dates that are not dates", () => {
    expect(read("/paris", "#d=2026-12-22").date).toBeUndefined();
    expect(read("/paris", "#d=2026-12-23").date).toBe("2026-12-23");
    expect(read("/paris", "#d=2027-01-05").date).toBe("2027-01-05");
    expect(read("/paris", "#d=2027-01-06").date).toBeUndefined();
    expect(read("/paris", "#d=2026-02-30").date).toBeUndefined();
    expect(read("/paris", "#d=tomorrow").date).toBeUndefined();
  });

  it("ignores times that are not times", () => {
    for (const t of ["24:00", "12:60", "9:00", "noon", "12:00:00", ""])
      expect(read("/paris", `#t=${t}`).minute).toBeUndefined();
    expect(read("/paris", "#t=00:00").minute).toBe(0);
  });

  it("ignores a corner outside the world or not whole", () => {
    expect(read("/paris", `#at=${WORLD},5`).corner).toBeUndefined();
    expect(read("/paris", "#at=1.5,2").corner).toBeUndefined();
    expect(read("/paris", "#at=-1,2").corner).toBeUndefined();
    expect(read("/paris", "#at=99999999999,2").corner).toBeUndefined();
  });

  it("ignores a very long hash altogether", () => {
    expect(read("/paris", "#m=5&" + "x=1&".repeat(10_000))).toEqual({
      page: "map",
      city: "paris",
    });
  });

  it("survives junk", () => {
    for (const hash of ["#", "#&&&", "#=", "#%", "#%E0%A4%A", "#m", "#__proto__=1"])
      expect(read("/paris", hash).city).toBe("paris");
  });
});

describe("writing an address", () => {
  const base = {
    page: "map" as const,
    city: "paris",
    minutes: 10,
    pace: 1.2,
    date: "2026-12-23",
    minute: 14 * 60,
    follow: true,
    stepFree: false,
    free: false,
    baby: false,
    corner: null,
  };

  it("leaves the defaults and the present out", () => {
    expect(writeAddress(base, cities)).toEqual({ path: "/paris", hash: "" });
  });

  it("leaves out a corner that came from the visitor's own position", () => {
    const out = writeAddress({ ...base, corner: { x: 5, y: 6, located: true } }, cities);
    expect(out.hash).toBe("");
    expect(writeAddress({ ...base, corner: { x: 5, y: 6 } }, cities).hash).toBe(
      "#at=5,6",
    );
  });

  it("says a chosen moment, the filters and the corner", () => {
    const w = writeAddress(
      { ...base, follow: false, minutes: 3, stepFree: true, corner: { x: 5, y: 6 } },
      cities,
    );
    expect(w).toEqual({
      path: "/paris",
      hash: "#m=3&stepfree=1&d=2026-12-23&t=14:00&at=5,6",
    });
  });

  it("writes the other pages without a hash", () => {
    expect(writeAddress({ ...base, page: "after-dark" }, cities)).toEqual({
      path: "/after-dark",
      hash: "",
    });
  });

  it("reads back what it wrote", () => {
    const s = { ...base, city: "newyork", follow: false, free: true, minutes: 15 };
    const w = writeAddress(s, cities);
    const a = read(w.path, w.hash);
    expect(a).toMatchObject({ city: "newyork", minutes: 15, free: true, minute: 840 });
  });
});

describe("the language in the address", () => {
  const offered = ["en", "de"] as const;
  const readIn = (path: string, hash = "") =>
    readAddress(path, hash, cities, today, offered);

  it("reads /de/paris as Paris in German, and /paris as no language at all", () => {
    expect(readIn("/de/paris")).toEqual({ page: "map", city: "paris", lang: "de" });
    expect(readIn("/paris")).toEqual({ page: "map", city: "paris" });
    expect(readIn("/de/how")).toEqual({ page: "how", city: null, lang: "de" });
    expect(readIn("/de")).toMatchObject({ page: "map", city: null, lang: "de" });
    expect(readIn("/de/paris", "#m=5")).toMatchObject({ minutes: 5, lang: "de" });
  });

  it("does not know a language the code does not have, so /sv/paris is no city", () => {
    expect(read("/sv/paris")).toEqual({ page: "map", city: null, unknown: "svparis" });
    expect(read("/hong-kong")).toEqual({ page: "map", city: null, unknown: "hongkong" });
    expect(read("/")).toEqual({ page: "map", city: null });
  });

  it("writes the language in front of the path, English not at all", () => {
    const base = {
      page: "map" as const,
      city: "paris",
      minutes: 10,
      pace: 1.2,
      date: "2026-12-23",
      minute: 840,
      follow: true,
      stepFree: false,
      free: false,
      baby: false,
      corner: null,
    };
    expect(writeAddress({ ...base, lang: "de" }, cities).path).toBe("/de/paris");
    expect(writeAddress({ ...base, lang: "en" }, cities).path).toBe("/paris");
    expect(writeAddress({ ...base, lang: "de", page: "how" }, cities).path).toBe(
      "/de/how",
    );
  });
});
