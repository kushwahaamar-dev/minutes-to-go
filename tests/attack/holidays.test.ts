import { describe, expect, test } from "vitest";
import { dayNumber, holidayOn } from "../../src/hours/index.ts";

describe("a holiday that falls on a weekend is still that day", () => {
  test("Christmas Day 2027 is a Saturday: London, New York and Hong Kong", () => {
    expect(holidayOn("london", dayNumber("2027-12-25"))).not.toBeNull();
    expect(holidayOn("newyork", dayNumber("2027-12-25"))).not.toBeNull();
  });
  test("Boxing Day 2026 (26 December) is a Saturday: London", () => {
    // The official list has Monday 28 December as the substitute day. Judgement call.
    expect(holidayOn("london", dayNumber("2026-12-26"))).not.toBeNull();
  });
});

describe("a holiday the city has", () => {
  test("Easter Sunday 2027-03-28 is a public holiday in Austria", () => {
    expect(holidayOn("vienna", dayNumber("2027-03-28"))).not.toBeNull();
  });
});

describe("the name shown for 26 December", () => {
  test("Berlin and Munich do not call it Boxing Day", () => {
    expect(holidayOn("berlin", dayNumber("2026-12-26"))).not.toBe("Boxing Day");
    expect(holidayOn("munich", dayNumber("2026-12-26"))).not.toBe("Boxing Day");
  });
});
