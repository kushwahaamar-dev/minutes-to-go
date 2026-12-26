import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Adapter } from "../data/lists/adapter.ts";
import { readHours } from "../data/lists/hours.ts";
import { night, recorded, recording } from "../scripts/nightly.ts";
import type { Toilet } from "../src/core/types.ts";

const toilet = (id: string): Toilet => ({
  id,
  from: "list",
  name: id,
  where: null,
  lon: 1,
  lat: 1,
  kind: "street",
  working: true,
  note: null,
  hours: readHours("8-17", "de"),
  access: "public",
  urinalOnly: false,
  free: null,
  price: null,
  stepFree: null,
  baby: null,
  touched: null,
  link: null,
});

const rows = (n: number) =>
  Array.from({ length: n }, (_, i) => toilet(`t${String(i).padStart(3, "0")}`));

function adapter(city: string, count: () => number | Error): Adapter {
  return {
    city,
    box: [0, 0, 2, 2],
    info: {
      title: "t",
      owner: "o",
      url: "u",
      licence: "l",
      licenceUrl: "lu",
      credit: "c",
      report: null,
    },
    fetch: async () => ({}),
    parse: () => {
      const n = count();
      if (n instanceof Error) throw n;
      return { toilets: rows(n), changed: "2026-01-01" };
    },
  };
}

function setup(over: { failing?: string; commitsToday?: string; status?: string } = {}) {
  const root = mkdtempSync(join(tmpdir(), "night-"));
  mkdirSync(join(root, "lists"));
  const ran: string[] = [];
  const size = { a: 40, b: 40, c: 40 };
  const adapters = (["a", "b", "c"] as const).map((id) =>
    adapter(id, () => (over.failing === id ? new Error("columns gone") : size[id])),
  );
  const night1 = (today = "2026-12-26") =>
    night({
      root,
      adapters,
      today,
      get: async () => "",
      say: () => undefined,
      run(command, args) {
        const line = `${command} ${args.join(" ")}`;
        ran.push(line);
        if (line.startsWith("git log")) return over.commitsToday ?? "";
        if (line.startsWith("git status")) return over.status ?? "M  lists/a.json";
        if (over.failing === "tests" && line.includes("vitest"))
          throw new Error("1 failed");
        return "";
      },
    });
  return { root, size, night: night1, ran };
}

describe("the nightly job", () => {
  it("makes the numbers, builds, tests and commits once", async () => {
    const t = setup();
    const r = await t.night();
    expect(r).toMatchObject({ committed: true });
    expect(t.ran.map((l) => l.split(" ").slice(0, 2).join(" "))).toEqual([
      "node scripts/numbers.ts",
      "npm run",
      "npx vitest",
      "git add",
      "git status",
      "git log",
      "git commit",
    ]);
    expect(t.ran.at(-1)).toContain("Refresh city lists, 2026-12-26");
  });

  it("does nothing more when no list changed", async () => {
    const t = setup();
    await t.night();
    t.ran.length = 0;
    const r = await t.night("2026-12-27");
    expect(r).toMatchObject({ committed: false, reason: "no list changed" });
    expect(t.ran).toEqual([]);
  });

  it("does not commit a second time in one night", async () => {
    const t = setup({ commitsToday: "abc123" });
    const r = await t.night();
    expect(r).toMatchObject({
      committed: false,
      reason: "a commit was already made today",
    });
  });

  it("commits nothing when git sees no change", async () => {
    const r = await setup({ status: "" }).night();
    expect(r).toMatchObject({ committed: false, reason: "nothing to commit" });
  });

  it("goes on with the other cities when one fails", async () => {
    const t = setup({ failing: "b" });
    const r = await t.night();
    expect(r.outcomes.map((o) => `${o.city} ${o.status}`)).toEqual([
      "a written",
      "b failed",
      "c written",
    ]);
    expect(r.committed).toBe(true);
    expect(readFileSync(join(t.root, "lists/c.json"), "utf8")).toContain('"city":"c"');
  });

  it("refuses a list that lost a fifth of its toilets, and keeps the old file", async () => {
    const t = setup();
    await t.night();
    const before = readFileSync(join(t.root, "lists/a.json"), "utf8");
    t.size.a = 32;
    const r = await t.night("2026-12-27");
    expect(r.outcomes[0]).toMatchObject({ city: "a", status: "failed" });
    expect(r.outcomes[0]!.message).toContain("40 rows became 32");
    expect(readFileSync(join(t.root, "lists/a.json"), "utf8")).toBe(before);
    t.size.a = 33;
    expect((await t.night("2026-12-28")).outcomes[0]!.status).toBe("written");
  });

  it("keeps none of it when the tests fail", async () => {
    const t = setup({ failing: "tests" });
    await expect(t.night()).rejects.toThrow("none was kept");
    expect(t.ran.at(-1)).toBe("git checkout -- lists docs/numbers.json");
    expect(t.ran.some((l) => l.startsWith("git commit"))).toBe(false);
  });
});

describe("recorded answers", () => {
  it("replays what was recorded and fails for what was not", async () => {
    const dir = mkdtempSync(join(tmpdir(), "answers-"));
    const live = async (url: string) => `answer to ${url}`;
    await recording(dir, live)("https://example.org/a");
    expect(await recorded(dir)("https://example.org/a")).toBe(
      "answer to https://example.org/a",
    );
    await expect(recorded(dir)("https://example.org/b")).rejects.toThrow(
      "nothing recorded",
    );
  });
});

describe("the cities the job refreshes", () => {
  it("leaves a list that cannot be fetched by a script alone, says so, and does not stop the others", async () => {
    const hand = {
      ...adapter("h", () => 40),
      byHand: "Download the file by hand from the council's page.",
    };
    let asked = 0;
    hand.fetch = async () => {
      asked++;
      return {};
    };
    const root = mkdtempSync(join(tmpdir(), "night-"));
    mkdirSync(join(root, "lists"));
    const r = await night({
      root,
      adapters: [
        hand,
        adapter("a", () => new Error("columns gone")),
        adapter("b", () => 40),
      ],
      today: "2026-12-26",
      get: async () => "",
      say: () => undefined,
      run: () => "",
    });
    expect(asked).toBe(0);
    expect(r.outcomes.map((o) => [o.city, o.status])).toEqual([
      ["h", "by hand"],
      ["a", "failed"],
      ["b", "written"],
    ]);
    expect(r.outcomes[0]!.message).toContain("by hand");
  });

  it("is only those that are switched on", async () => {
    const { published } = await import("../data/lists/cities/index.ts");
    const { allCities } = await import("../data/streets/switch.ts");
    const off = Object.entries(allCities())
      .filter(([, c]) => c.off)
      .map(([id]) => id);
    expect(off).toContain("hongkong");
    const cities = published().map((a) => a.city);
    expect(cities).not.toContain("hongkong");
    expect(cities).toContain("newyork");
  });
});
