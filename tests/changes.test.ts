import { describe, expect, it } from "vitest";
import { changeOn, land } from "../src/clock/changes.ts";

describe("the nights the clocks change", () => {
  it("finds the hour that does not exist when they go forward", () => {
    for (const [city, date] of [
      ["newyork", "2027-03-14"],
      ["paris", "2027-03-28"],
      ["berlin", "2027-03-28"],
    ] as const)
      expect(changeOn(city, date), `${city} ${date}`).toEqual({
        kind: "forward",
        from: 120,
        to: 180,
      });
  });

  it("finds the hour that comes twice when they go back", () => {
    expect(changeOn("newyork", "2027-11-07")).toEqual({
      kind: "back",
      from: 60,
      to: 120,
    });
    expect(changeOn("paris", "2027-10-31")).toEqual({ kind: "back", from: 120, to: 180 });
    expect(changeOn("vienna", "2027-10-31")).toEqual({
      kind: "back",
      from: 120,
      to: 180,
    });
  });

  it("finds nothing on an ordinary day, the day before or after, or in Hong Kong", () => {
    for (const [city, date] of [
      ["newyork", "2027-03-13"],
      ["newyork", "2027-03-15"],
      ["newyork", "2026-12-23"],
      ["paris", "2027-10-30"],
      ["paris", "2027-11-01"],
      ["hongkong", "2027-03-28"],
      ["hongkong", "2027-10-31"],
    ] as const)
      expect(changeOn(city, date), `${city} ${date}`).toBeNull();
  });

  it("moves the flag out of the hour that does not exist", () => {
    const forward = changeOn("newyork", "2027-03-14");
    expect(land(150, forward)).toBe(180);
    expect(land(150, forward, -1)).toBe(105);
    expect(land(119, forward)).toBe(119);
    expect(land(180, forward)).toBe(180);
    expect(land(150, changeOn("newyork", "2027-11-07"))).toBe(150);
    expect(land(150, null)).toBe(150);
  });
});
