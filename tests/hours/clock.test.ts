import { expect, test } from "vitest";
import { now } from "../../src/hours/index.ts";

const utc = (s: string) => Date.parse(s + "Z");

test("the city's own clock, not the device's", () => {
  expect(now("new-york", utc("2026-12-26T03:30:00"))).toEqual({
    date: "2026-12-25",
    minute: 22 * 60 + 30,
  });
  expect(now("paris", utc("2026-12-26T03:30:00"))).toEqual({
    date: "2026-12-26",
    minute: 4 * 60 + 30,
  });
});

test("midnight is minute 0 of the new day", () => {
  expect(now("berlin", utc("2026-12-25T23:00:00"))).toEqual({
    date: "2026-12-26",
    minute: 0,
  });
});

test("Paris, when the clocks go forward (2027-03-28, 02:00 becomes 03:00)", () => {
  expect(now("paris", utc("2027-03-28T00:59:00"))).toEqual({
    date: "2027-03-28",
    minute: 119,
  });
  expect(now("paris", utc("2027-03-28T01:00:00"))).toEqual({
    date: "2027-03-28",
    minute: 180,
  });
});

test("Paris, when the clocks go back (2027-10-31, 03:00 becomes 02:00)", () => {
  expect(now("paris", utc("2027-10-30T23:59:00"))).toEqual({
    date: "2027-10-31",
    minute: 119,
  });
  expect(now("paris", utc("2027-10-31T00:00:00"))).toEqual({
    date: "2027-10-31",
    minute: 120,
  });
  expect(now("paris", utc("2027-10-31T00:59:00"))).toEqual({
    date: "2027-10-31",
    minute: 179,
  });
  expect(now("paris", utc("2027-10-31T01:00:00"))).toEqual({
    date: "2027-10-31",
    minute: 120,
  });
  expect(now("paris", utc("2027-10-31T22:59:00"))).toEqual({
    date: "2027-10-31",
    minute: 1439,
  });
});

test("New York, when the clocks go forward (2027-03-14) and back (2027-11-07)", () => {
  expect(now("new-york", utc("2027-03-14T06:59:00"))).toEqual({
    date: "2027-03-14",
    minute: 119,
  });
  expect(now("new-york", utc("2027-03-14T07:00:00"))).toEqual({
    date: "2027-03-14",
    minute: 180,
  });
  expect(now("new-york", utc("2027-11-07T05:30:00"))).toEqual({
    date: "2027-11-07",
    minute: 90,
  });
  expect(now("new-york", utc("2027-11-07T06:30:00"))).toEqual({
    date: "2027-11-07",
    minute: 90,
  });
});

test("London keeps winter time at New Year and moves in March", () => {
  expect(now("london", utc("2027-03-28T00:59:00"))).toEqual({
    date: "2027-03-28",
    minute: 59,
  });
  expect(now("london", utc("2027-03-28T01:00:00"))).toEqual({
    date: "2027-03-28",
    minute: 120,
  });
});
