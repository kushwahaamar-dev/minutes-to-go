import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadCity, loadList } from "../../src/app/files.ts";
import type { CityInfo } from "../../src/app/state.ts";
import { createEngine } from "../../src/engine/engine.ts";
import { withOpen } from "../../src/engine/open.ts";
import { LoadProblem } from "../../src/load/fetch.ts";

const city: CityInfo = {
  id: "lyon",
  slug: "lyon",
  name: "Lyon",
  streets: "streets/lyon.bin",
  list: "lists/lyon.json",
  lat: 45.7,
  lon: 4.8,
};
const json = (value: unknown, type = "application/json") =>
  new Response(typeof value === "string" ? value : JSON.stringify(value), {
    headers: { "content-type": type },
  });
const quiet = () => undefined;
const never = new AbortController().signal;
const problem = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e) => (e instanceof LoadProblem ? e.problem : String(e)),
  );

let calls: string[];
beforeEach(() => {
  vi.useFakeTimers();
  calls = [];
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("a city's list", () => {
  const ok = { city: "lyon", toilets: [], list: {} };

  it("is fetched at most once a day in one visit, and fresh after that", async () => {
    vi.stubGlobal("fetch", async (url: string) => {
      calls.push(url);
      return json(ok);
    });
    await loadList(city);
    await loadList(city);
    vi.setSystemTime(Date.now() + 23 * 3600_000);
    await loadList(city);
    expect(calls).toHaveLength(1);
    vi.setSystemTime(Date.now() + 2 * 3600_000);
    await loadList(city);
    expect(calls).toHaveLength(2);
  });

  it("says page for HTML, cut for half a file and damaged for another city's list", async () => {
    const other = { ...city, id: "paris", list: "lists/paris.json" };
    for (const [answer, id, expected] of [
      ["<!doctype html><title>x</title>", "paris", "page"],
      ['{"city":"paris","toil', "paris", "cut"],
      [JSON.stringify(ok), "paris", "damaged"],
    ] as const) {
      vi.stubGlobal("fetch", async () => json(answer, "text/plain"));
      expect(await problem(loadList({ ...other, id }))).toBe(expected);
    }
  });

  it("is not kept when it failed", async () => {
    const again = { ...city, id: "berlin", list: "lists/berlin.json" };
    vi.stubGlobal("fetch", async () => new Response("", { status: 500 }));
    expect(await problem(loadList(again))).toBe("server");
    vi.stubGlobal("fetch", async () => json({ ...ok, city: "berlin" }));
    expect(await problem(loadList(again))).toBeNull();
  });
});

describe("a city's street file", () => {
  it("says page when a web page comes in its place", async () => {
    vi.stubGlobal("fetch", async (url: string) =>
      url.includes("streets")
        ? new Response("<html>", {
            headers: { "content-type": "application/octet-stream" },
          })
        : json({ city: "lyon", toilets: [], list: {} }),
    );
    expect(await problem(loadCity(city, never, quiet, withOpen(createEngine())))).toBe(
      "page",
    );
  });

  it("says cut for a file that stops after its header", async () => {
    vi.stubGlobal("fetch", async (url: string) =>
      url.includes("streets")
        ? new Response(new Uint8Array([0x4d, 0x54, 0x47, 0x43, 4, 2]))
        : json({ city: "lyon", toilets: [], list: {} }),
    );
    expect(await problem(loadCity(city, never, quiet, withOpen(createEngine())))).toBe(
      "cut",
    );
  });
});
