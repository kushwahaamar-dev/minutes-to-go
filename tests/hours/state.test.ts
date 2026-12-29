import { expect, test, describe } from "vitest";
import { listAgeDays, nextChange, nextOpening, state } from "../../src/hours/index.ts";
import { everyDay, hours, list, season, toilet, week, withDay } from "../helpers.ts";

const L = list("berlin"); // Berlin: holidays are known, 2026-12-20 is the fetch date
// 2026-12-23 is a Wednesday, 2026-12-25 a public holiday (Friday).
const at = (date: string, h: number, m = 0) => ({ date, minute: h * 60 + m });

describe("a plain week", () => {
  const t = toilet(hours([season(week([2, 8, 20]))]));
  test("opens on its first minute and shuts on its last", () => {
    expect(state(t, at("2026-12-23", 7, 59), L)).toBe("shut");
    expect(state(t, at("2026-12-23", 8), L)).toBe("open");
    expect(state(t, at("2026-12-23", 19, 59), L)).toBe("open");
    expect(state(t, at("2026-12-23", 20), L)).toBe("shut");
  });
  test("an empty day stays shut", () => {
    expect(state(t, at("2026-12-22", 12), L)).toBe("shut");
  });
});

describe("nights that pass midnight", () => {
  // Friday 20:00 to 02:00 on Saturday.
  const t = toilet(hours([season(withDay(week(), 4, [1200, 1560]))]));
  test("run into the next day and stop at the listed minute", () => {
    expect(state(t, at("2026-12-25", 23, 59), L)).toBe("open"); // a holiday the list says nothing against
    expect(state(t, at("2026-12-26", 1, 59), L)).toBe("open");
    expect(state(t, at("2026-12-26", 2), L)).toBe("shut");
  });
  test("do not leak into other days", () => {
    expect(state(t, at("2026-12-27", 1), L)).toBe("shut");
    expect(state(t, at("2026-12-18", 21), L)).toBe("open");
    expect(state(t, at("2026-12-19", 1), L)).toBe("open");
    expect(state(t, at("2026-12-19", 2), L)).toBe("shut");
  });
});

describe("seasons", () => {
  const winter = season(withDay(everyDay(8, 16), 1, [1320, 1500]), {
    from: "11-01",
    to: "03-31",
  });
  const summer = season(everyDay(6, 22), {
    from: "04-01",
    to: "10-31",
    outside: "unsure",
  });
  const t = toilet(hours([winter, summer]));
  test("a season over New Year covers both sides", () => {
    expect(state(t, at("2026-12-30", 9), L)).toBe("open");
    expect(state(t, at("2027-01-06", 9), L)).toBe("open");
    expect(state(t, at("2027-01-06", 17), L)).toBe("shut");
  });
  test("a night keeps going into the next season", () => {
    // Tuesday 2027-03-30 22:00 to 01:00; Wednesday 31 March is still winter, 1 April is summer
    expect(state(t, at("2027-03-31", 0, 30), L)).toBe("open");
    const night = toilet(
      hours([
        season(withDay(everyDay(8, 16), 2, [1320, 1500]), { from: "01-01", to: "03-31" }),
        season(everyDay(6, 22), { from: "04-01", to: "12-31" }),
      ]),
    );
    // Wednesday 2027-03-31 22:00 to 01:00 on 1 April, which is summer, where midnight is shut
    expect(state(night, at("2027-04-01", 0, 30), L)).toBe("open");
    expect(state(night, at("2027-04-01", 1), L)).toBe("shut");
  });
  test("the outside rule", () => {
    expect(state(t, at("2026-07-01", 5), L)).toBe("unsure");
    expect(state(t, at("2026-07-01", 23), L)).toBe("unsure");
    expect(state(t, at("2026-12-30", 17), L)).toBe("shut");
  });
  test("a season with no hours and an unsure outside says nothing is known", () => {
    const shoulder = toilet(
      hours([
        season(week(), { from: "04-01", to: "05-31", outside: "unsure" }),
        season(everyDay(0, 24), { from: "06-01", to: "08-31" }),
      ]),
    );
    expect(state(shoulder, at("2027-04-14", 12), L)).toBe("unsure");
    expect(state(shoulder, at("2027-07-14", 12), L)).toBe("open");
    expect(state(shoulder, at("2027-02-14", 12), L)).toBe("shut");
  });
  test("days in no season are shut", () => {
    const gap = toilet(hours([season(everyDay(8, 20), { from: "05-01", to: "09-30" })]));
    expect(state(gap, at("2026-10-01", 12), L)).toBe("shut");
    expect(state(gap, at("2026-09-30", 12), L)).toBe("open");
  });
});

describe("what is never open", () => {
  const open = hours([season(everyDay(0, 24))]);
  test("closed or out of order", () => {
    expect(state(toilet(open, { working: false }), at("2026-12-23", 12), L)).toBe("out");
  });
  test("an OpenStreetMap toilet is unsure, or out", () => {
    expect(state(toilet(open, { from: "osm" }), at("2026-12-23", 12), L)).toBe("unsure");
    expect(
      state(toilet(open, { from: "osm", working: false }), at("2026-12-23", 12), L),
    ).toBe("out");
  });
  test("an entry a second source contradicts is never open, one it confirms still is", () => {
    const check = {
      source: "https://example.org",
      date: "2026-12-26",
      words: "Shuts at 8.",
    };
    const m = at("2026-12-23", 12);
    expect(
      state(toilet(open, { check: { ...check, verdict: "contradicted" } }), m, L),
    ).toBe("unsure");
    expect(state(toilet(open, { check: { ...check, verdict: "confirmed" } }), m, L)).toBe(
      "open",
    );
  });
  test("urinals, partner cafés and customers' toilets", () => {
    expect(state(toilet(open, { urinalOnly: true }), at("2026-12-23", 12), L)).toBe(
      "unsure",
    );
    expect(state(toilet(open, { access: "ask" }), at("2026-12-23", 12), L)).toBe(
      "unsure",
    );
    expect(state(toilet(open, { access: "customers" }), at("2026-12-23", 12), L)).toBe(
      "unsure",
    );
  });
  test("hours nobody can read", () => {
    expect(state(toilet(hours([], { read: "unread" })), at("2026-12-23", 12), L)).toBe(
      "unsure",
    );
    expect(state(toilet(hours([], { read: "none" })), at("2026-12-23", 12), L)).toBe(
      "unsure",
    );
  });
});

describe("an entry's own date", () => {
  test("a register kept by the owner may leave an entry alone for years", () => {
    const old = toilet(hours([season(everyDay(0, 24))]), { touched: "2012-05-01" });
    expect(state(old, at("2026-12-23", 12), L)).toBe("open");
  });
});

describe("old lists", () => {
  const t = toilet(hours([season(everyDay(0, 24))]));
  test("a year and a day old lights nothing", () => {
    const old = list("berlin", [], "2025-12-23");
    expect(state(t, at("2026-12-23", 12), old)).toBe("open"); // 365 days
    expect(state(t, at("2026-12-24", 12), old)).toBe("unsure"); // 366 days
    expect(state(toilet(t.hours, { working: false }), at("2026-12-24", 12), old)).toBe(
      "unsure",
    );
  });
});

describe("public holidays", () => {
  const holiday = "2026-12-25"; // Berlin, Friday
  const day = hours([season(everyDay(8, 20))]);
  const around = hours([season(everyDay(0, 24))]);
  const nightly = hours([season(withDay(everyDay(8, 20), 3, [1200, 1560]))]);
  test("unless the list speaks, only toilets listed round the clock stay open", () => {
    expect(state(toilet({ ...day, holidays: null }), at(holiday, 12), L)).toBe("unsure");
    expect(state(toilet({ ...around, holidays: null }), at(holiday, 12), L)).toBe("open");
    expect(state(toilet({ ...day, holidays: null }), at("2026-12-24", 12), L)).toBe(
      "open",
    );
  });
  test("a list that says shut or same", () => {
    expect(state(toilet({ ...around, holidays: "shut" }), at(holiday, 12), L)).toBe(
      "shut",
    );
    expect(state(toilet({ ...day, holidays: "same" }), at(holiday, 12), L)).toBe("open");
    expect(state(toilet({ ...day, holidays: "same" }), at(holiday, 21), L)).toBe("shut");
  });
  test("nearly round the clock is not round the clock", () => {
    const almost = hours([season(everyDay(0, 23))], { holidays: null });
    expect(state(toilet(almost), at(holiday, 12), L)).toBe("unsure");
    const chained = hours([season(withDay(everyDay(6, 24), 0, [0, 1440]))], {
      holidays: null,
    });
    expect(state(toilet(chained), at(holiday, 12), L)).toBe("unsure");
    const spilled = hours([season(everyDay(6, 30))], { holidays: null }); // 06:00 to 06:00 each day
    expect(state(toilet(spilled), at(holiday, 12), L)).toBe("open");
  });
  test("the calendar day of the moment decides, also after midnight", () => {
    const t = toilet({ ...nightly, holidays: null });
    // Wednesday 24 Dec 20:00 to 02:00 on the 25th, a holiday
    expect(state(t, at("2026-12-25", 1), L)).toBe("unsure");
    // 26 December is a holiday too, the list says nothing, and no night runs into it
    expect(state(t, at("2026-12-26", 1), L)).toBe("unsure");
    expect(state(t, at("2026-12-27", 1), L)).toBe("shut");
  });
  test("a holiday that is not on this city's calendar", () => {
    expect(
      state(toilet({ ...day, holidays: null }), at("2026-12-25", 12), list("new-york")),
    ).toBe("unsure");
    expect(
      state(toilet({ ...day, holidays: null }), at("2026-12-28", 12), list("new-york")),
    ).toBe("open");
  });
});

describe("when it changes next", () => {
  const t = toilet(hours([season(week([2, 8, 20], [3, 8, 20]))]));
  test("later today, tomorrow, never", () => {
    expect(nextChange(t, at("2026-12-23", 9), L)).toBe(20 * 60);
    expect(nextChange(t, at("2026-12-23", 21), L)).toBe(1440 + 8 * 60);
    expect(nextChange(t, at("2026-12-23", 7), L)).toBe(8 * 60);
    const always = toilet(hours([season(everyDay(0, 24))]));
    expect(nextChange(always, at("2026-12-23", 9), L)).toBeNull();
    expect(
      nextChange(toilet(hours([], { read: "none" })), at("2026-12-23", 9), L),
    ).toBeNull();
  });
  test("a holiday ahead counts", () => {
    const d = toilet({ ...hours([season(everyDay(0, 24))]), holidays: null }, {});
    expect(nextChange(d, at("2026-12-24", 12), L)).toBeNull(); // around the clock stays open
    const w = toilet({ ...hours([season(everyDay(8, 20))]), holidays: null });
    expect(nextChange(w, at("2026-12-24", 21), L)).toBe(1440); // the holiday begins: unsure
  });
  test("a night over midnight", () => {
    const n = toilet(hours([season(withDay(week(), 2, [1200, 1560]))]));
    expect(nextChange(n, at("2026-12-23", 22), L)).toBe(1560);
  });
});

describe("when a shut toilet is next listed as open", () => {
  const daily = (holidays: null | "same") =>
    toilet({ ...hours([season(everyDay(8, 20))]), holidays });
  test("on Saturday evening, Monday", () => {
    const working = [0, 1, 2, 3, 4].map((d): [number, number, number] => [d, 8, 18]);
    const t = toilet(hours([season(week(...working))]));
    expect(nextOpening(t, at("2027-01-09", 19), L)).toBe(2 * 1440 + 8 * 60);
  });
  test("a holiday the list says nothing about is no opening", () => {
    // Christmas Day and the day after are holidays, so the 27th is the next day it is listed as open.
    expect(state(daily(null), at("2026-12-25", 12), L)).toBe("unsure");
    expect(nextOpening(daily(null), at("2026-12-24", 21), L)).toBe(3 * 1440 + 8 * 60);
    expect(nextOpening(daily("same"), at("2026-12-24", 21), L)).toBe(1440 + 8 * 60);
  });
  test("a winter closing has none within 15 days", () => {
    const summer = toilet(
      hours([{ ...season(everyDay(8, 20)), from: "04-01", to: "10-31" }]),
    );
    expect(state(summer, at("2026-12-28", 12), L)).toBe("shut");
    expect(nextOpening(summer, at("2026-12-28", 12), L)).toBeNull();
    expect(nextOpening(summer, at("2027-03-25", 12), L)).toBe(7 * 1440 + 8 * 60);
  });
});

describe("how old a list is", () => {
  test("in days on the date asked about, so a list ages while someone looks ahead", () => {
    const old = list("berlin", [], "2026-11-01");
    expect(listAgeDays(old, "2026-12-16")).toBe(45);
    expect(listAgeDays(old, "2026-12-26")).toBe(55);
    expect(listAgeDays(old, "2026-11-01")).toBe(0);
  });
});
