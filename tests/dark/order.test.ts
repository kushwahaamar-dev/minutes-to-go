import { describe, expect, it } from "vitest";
import { everyDay, hours, list, season, toilet } from "../helpers.ts";
import {
  changeShare,
  mostDifferent,
  orderByChange,
  profileOf,
  type Profile,
} from "../../src/dark/order.ts";

/** A toilet listed for the hours given (in hours of the day), or one whose hours nobody can read. */
const entry = (id: string, from: number, to: number) =>
  toilet(hours([season(everyDay(from, to))]), { id });
const unread = (id: string) => toilet(hours([], { read: "none" }), { id });

const profile = (
  id: string,
  listed: number,
  readable: number,
  changed: number,
  open14: number,
  open23: number,
): Profile => ({ id, listed, readable, changed, open14, open23 });

describe("how much a city's windows change between 14:00 and 23:00", () => {
  it("is the share of readable entries whose state differs", () => {
    expect(changeShare(profile("a", 10, 8, 6, 8, 2))).toBeCloseTo(0.75);
    expect(changeShare(profile("b", 10, 0, 0, 0, 0))).toBe(0);
  });

  it("counts only entries with hours we can read, from the list itself", () => {
    const p = profileOf(
      "paris",
      list("paris", [
        entry("day", 8, 16),
        entry("round", 0, 24),
        entry("late", 10, 24),
        unread("unknown"),
      ]),
      "2026-12-23",
    );
    expect(p).toMatchObject({ listed: 4, readable: 3, changed: 1, open14: 3, open23: 2 });
  });

  it("puts the city with the most changed windows first, not the one with the highest share", () => {
    const order = orderByChange([
      profile("paris", 600, 580, 240, 409, 165),
      profile("newyork", 1097, 900, 740, 746, 15),
      profile("berlin", 523, 520, 60, 367, 307),
      profile("rostock", 62, 50, 45, 40, 5),
      profile("freiburg", 15, 15, 14, 14, 0),
    ]);
    expect(order.map((p) => p.id)).toEqual([
      "newyork",
      "paris",
      "berlin",
      "rostock",
      "freiburg",
    ]);
  });

  it("breaks a tie by name, so the order never depends on how the lists came in", () => {
    const a = profile("b", 10, 10, 5, 8, 3);
    const b = profile("a", 10, 10, 5, 8, 3);
    expect(orderByChange([a, b]).map((p) => p.id)).toEqual(["a", "b"]);
    expect(orderByChange([b, a]).map((p) => p.id)).toEqual(["a", "b"]);
  });
});

describe("the eight cities the comparison picture shows", () => {
  const many = [
    profile("newyork", 1000, 900, 700, 750, 15),
    profile("paris", 600, 580, 240, 410, 165),
    profile("berlin", 520, 520, 60, 370, 307),
    profile("vienna", 258, 250, 20, 165, 143),
    profile("munich", 230, 220, 50, 154, 109),
    profile("lyon", 137, 130, 75, 109, 34),
    profile("brisbane", 584, 500, 300, 400, 115),
    profile("sanfrancisco", 205, 200, 60, 70, 3),
    profile("cologne", 178, 150, 100, 120, 69),
    profile("rostock", 62, 60, 25, 40, 12),
    profile("wellington", 300, 280, 5, 280, 275),
    profile("freiburg", 100, 100, 10, 90, 80),
  ];

  it("keeps all of them when there are eight or fewer", () => {
    expect(mostDifferent(many.slice(0, 5))).toHaveLength(5);
  });

  it("takes eight, starting with the city that changes most", () => {
    const picked = mostDifferent(many);
    expect(picked).toHaveLength(8);
    expect(picked).toContain("newyork");
    expect(new Set(picked).size).toBe(8);
  });

  it("takes the near-white city and the near-black city, which differ most", () => {
    const picked = mostDifferent(many);
    expect(picked).toContain("wellington");
    expect(picked).toContain("sanfrancisco");
  });

  it("gives the same eight whatever the order the cities arrive in", () => {
    const a = mostDifferent(many);
    const b = mostDifferent([...many].reverse());
    expect([...a].sort()).toEqual([...b].sort());
  });
});
