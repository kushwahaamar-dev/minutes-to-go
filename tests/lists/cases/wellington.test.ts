import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { wellington, wellingtonHours } from "../../../data/lists/cities/wellington.ts";
import { readHours } from "../../../data/lists/hours.ts";
import { actual, expected } from "../notation.ts";
import { CASES } from "./wellington.ts";

const sample = (name: string) =>
  readFileSync(join(import.meta.dirname, "..", "samples", name), "utf8");
const raw = { data: sample("wellington.json"), meta: sample("wellington-item.json") };
const parsed = wellington.parse(raw);
const byName = (name: string) => parsed.toilets.find((t) => t.name === name)!;

test.each(CASES)("hours %s: %j", (lang, text, answer) => {
  const want = expected(answer);
  const got = readHours(text, lang);
  expect(got.read).toBe(want.read);
  if (want.read === "read") expect(actual(got)).toEqual(want.cells);
});

const ALL = "Mo-Su";

/** 25 real open_hours values, answered by hand before the adapter ran. */
const ROWS: [string | null, string][] = [
  ["7am-9pm", `${ALL} 07:00-21:00`],
  ["24 hours", `${ALL} 00:00-24:00`],
  ["7am-11pm", `${ALL} 07:00-23:00`],
  ["6am-9pm", `${ALL} 06:00-21:00`],
  ["7am-10pm", `${ALL} 07:00-22:00`],
  ["7am-7pm", `${ALL} 07:00-19:00`],
  ["6am-10pm", `${ALL} 06:00-22:00`],
  ["7am-9pm<br>Changing rooms closed 1 June-31 August", `${ALL} 07:00-21:00`],
  ["7am-7pm (winter)<br>7am-9pm (summer)", "unread"],
  ["One cubicle 24 hours<br>One cubicle 7am-9pm", "unread"],
  ["6am-Midnight", `${ALL} 06:00-24:00`],
  ["10am-5:30pm", `${ALL} 10:00-17:30`],
  ["6am-7pm (winter)<br>6am-9pm (summer)<br>Changing rooms open with bookings", "unread"],
  [
    "Closed until June 2027 due to Civic Square refurbishment works. The nearest public toilet is across the road at Whairepo Lagoon, 29 Jervois Street.",
    "unread",
  ],
  ["7am-9pm summer during daylight-saving time<br>Closed winter", "unread"],
  [
    "Monday-Thursday: 7:30am-6pm<br>Friday: 7:30am-7pm<br>Saturday: 8am-4pm<br>Sunday: 10am-4pm<br>One 24 hour cubicle",
    "unread",
  ],
  ["7am-9pm (winter)<br>6am-10pm (summer)", "unread"],
  ["Public toilets 24 hours<br>Changing rooms open with bookings", `${ALL} 00:00-24:00`],
  [
    "Monday-Friday: 9am-4pm<br>Weekends: 10am-3pm<br>Weekends, 30 April-1 September: closed",
    "unread",
  ],
  ["6am-7pm (winter)<br>7am-9pm (summer)", "unread"],
  ["7am-6pm (winter)<br>7am-9pm (summer)", "unread"],
  [
    "Monday-Wednesday: 24 hours<br>Thursday-Sunday: 7am-9pm",
    "Mo-We 00:00-24:00; Th-Su 07:00-21:00",
  ],
  [
    "Three cubicles open 24 hours<br>Three cubicles open 7am-9pm<br>Urinal room open 24 hours",
    "unread",
  ],
  ["Three cubicles 7am-11pm<br>Two cubicles 24 hours", "unread"],
  [null, "none"],
];

test.each(ROWS)("adapter hours %j", (text, answer) => {
  const want = expected(answer);
  const got = wellingtonHours(text);
  expect(got.raw).toBe(text);
  expect(got.read).toBe(want.read);
  if (want.read === "read") expect(actual(got)).toEqual(want.cells);
  else expect(got.seasons).toEqual([]);
});

test("the sample parses, with the day the layer was last saved", () => {
  expect(parsed.toilets).toHaveLength(30);
  expect(parsed.changed).toBe("2026-09-25");
});

test("a closure notice takes the toilet out and keeps the words", () => {
  const t = byName("Te Ngākau Civic Square");
  expect(t.working).toBe(false);
  expect(t.note).toMatch(/^Closed until June 2027/);
  expect(byName("Princess Bay").working).toBe(true);
});

test("a row that names changing rooms and no toilet is not a public toilet", () => {
  expect(byName("Island Bay Surf Club").access).toBe("ask");
  expect(byName("Island Bay Surf Club").stepFree).toBe(false);
  expect(byName("Wakefield Park Pavilion").access).toBe("public");
});

test("ids are the council's GlobalID and the list says nothing on price", () => {
  const t = byName("Courtenay Place");
  expect(t.id).toBe("wel-f515edeb-897d-41e0-ab0f-c8f9e643c44d");
  expect([t.free, t.price, t.baby, t.stepFree]).toEqual([null, null, true, true]);
});

test("Wellington stops when the layer loses a column", () => {
  const text = raw.data.replaceAll("open_hours", "hours");
  expect(() => wellington.parse({ ...raw, data: text })).toThrow("columns gone");
});
