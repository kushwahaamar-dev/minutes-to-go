import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import {
  CityFileError,
  coarseEnd,
  QUANTUM,
  readCoarse,
  readStreets,
} from "../../src/city/index.ts";
import { crc32 } from "../../src/city/codec.ts";
import { HEADER } from "../../src/city/container.ts";
import { writeStreets } from "../../src/city/write.ts";
import type { Streets, Toilet } from "../../src/core/types.ts";
import { noBarriers } from "../town.ts";

const Q = QUANTUM;

const toilet = (id: string, hours: string | null): Toilet => ({
  id,
  from: "osm",
  name: "Sanisette",
  where: "1 Rue Test",
  lon: 2.35,
  lat: 48.85,
  kind: "street",
  working: true,
  note: null,
  hours: {
    raw: hours,
    read: hours === null ? "none" : "unread",
    seasons: [],
    holidays: null,
  },
  access: "public",
  urinalOnly: false,
  free: true,
  price: null,
  stepFree: null,
  baby: false,
  touched: "2026-01-02",
  link: null,
});

/** Three joints, a plain line, a line with a bend, a loop. */
function small(): Streets {
  const jx = Int32Array.from([0, 400, 400].map((v) => v * Q));
  const jy = Int32Array.from([0, 0, 300].map((v) => v * Q));
  const line = (pts: [number, number][]) => pts.map(([x, y]) => [x * Q, y * Q] as const);
  const shapes = [
    line([
      [0, 0],
      [400, 0],
    ]),
    line([
      [400, 0],
      [450, 150],
      [400, 300],
    ]),
    line([
      [400, 300],
      [500, 400],
      [600, 300],
      [400, 300],
    ]),
  ];
  const first = [0];
  for (const s of shapes) first.push(first[first.length - 1]! + s.length);
  const flat = shapes.flat();
  return {
    city: "test",
    made: "2026-12-25",
    joints: { x: jx, y: jy },
    lines: {
      a: Uint32Array.from([0, 1, 2]),
      b: Uint32Array.from([1, 2, 2]),
      metres: Float32Array.from([40.5, 96.5, 90].map(Math.fround)),
      kind: Uint8Array.from([0, 1, 5]),
      name: Uint16Array.from([1, 0, 2]),
      first: Uint32Array.from(first),
      x: Int32Array.from(flat.map((p) => p[0])),
      y: Int32Array.from(flat.map((p) => p[1])),
    },
    names: ["", "Rue Haute", "Rond-Point"],
    ground: [
      {
        kind: "land",
        rings: [
          Int32Array.from([0, 0, 40000, 0, 40000, 40000, 0, 0]),
          Int32Array.from([400, 400, 800, 400, 800, 800, 400, 400]),
        ],
      },
    ],
    barriers: {
      first: Uint32Array.from([0, 3, 5]),
      x: Int32Array.from([0, 160, 480, 64, 64]),
      y: Int32Array.from([800, 832, 832, 0, 1600]),
    },
    labels: [
      { text: "Quartier", x: 400, y: 800, kind: "quarter", rank: 2 },
      { text: "Seine", x: 0, y: 48, kind: "water", rank: 0 },
    ],
    spots: [
      { text: "Rue Haute", area: "Paris 11e", kind: "street", x: 800, y: 0 },
      { text: "Rue Haute", area: "Lyon 3e", kind: "street", x: 0, y: 4000 },
      { text: "Gare", area: null, kind: "station", x: 16, y: 32 },
    ],
    mapped: [
      toilet("osm:node/1", "Mo-Su 08:00-20:00; PH off"),
      toilet("osm:node/2", null),
    ],
  };
}

describe("the city file", () => {
  test("gives back what was written", async () => {
    const s = small();
    expect(await readStreets(writeStreets(s))).toEqual(s);
  });

  test("keeps hours word for word, with the quote marks and umlauts", async () => {
    const s = small();
    s.mapped[0]!.hours.raw = 'Mo-Fr 08:00-18:00 "nach Absprache"; Sa Ö-Zeit "☂"';
    const back = await readStreets(writeStreets(s));
    expect(back.mapped[0]!.hours.raw).toBe(s.mapped[0]!.hours.raw);
  });

  test("an empty city comes back empty", async () => {
    const s = small();
    const empty: Streets = {
      ...s,
      joints: { x: new Int32Array(0), y: new Int32Array(0) },
      lines: {
        a: new Uint32Array(0),
        b: new Uint32Array(0),
        metres: new Float32Array(0),
        kind: new Uint8Array(0),
        name: new Uint16Array(0),
        first: new Uint32Array(1),
        x: new Int32Array(0),
        y: new Int32Array(0),
      },
      names: [""],
      ground: [],
      barriers: noBarriers,
      labels: [],
      spots: [],
      mapped: [],
    };
    expect(await readStreets(writeStreets(empty))).toEqual(empty);
  });

  test("random cities come back the same", async () => {
    const city = fc
      .record({
        n: fc.integer({ min: 1, max: 12 }),
        seed: fc.array(fc.integer({ min: -50000, max: 50000 }), {
          minLength: 80,
          maxLength: 80,
        }),
      })
      .map(({ n, seed }): Streets => {
        const at = (i: number) => seed[i % seed.length]! * Q;
        const jx = Int32Array.from({ length: n }, (_, i) => at(i) + 2 ** 29);
        const jy = Int32Array.from({ length: n }, (_, i) => at(i + 7) + 2 ** 29);
        const ends = Array.from(
          { length: n * 2 },
          (_, i) =>
            [Math.min(i % n, (i * 5 + 1) % n), Math.max(i % n, (i * 5 + 1) % n)] as const,
        ).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
        const first = [0];
        const x: number[] = [];
        const y: number[] = [];
        ends.forEach(([a, b], i) => {
          x.push(jx[a]!);
          y.push(jy[a]!);
          for (let k = 0; k < i % 4; k++) {
            x.push(at(i * 3 + k) + 2 ** 29);
            y.push(at(i * 3 + k + 11) + 2 ** 29);
          }
          x.push(jx[b]!);
          y.push(jy[b]!);
          first.push(x.length);
        });
        return {
          ...small(),
          joints: { x: jx, y: jy },
          lines: {
            a: Uint32Array.from(ends.map((e) => e[0])),
            b: Uint32Array.from(ends.map((e) => e[1])),
            metres: Float32Array.from(ends.map((_, i) => Math.fround(i * 12.5))),
            kind: Uint8Array.from(ends.map((_, i) => i % 6)),
            name: Uint16Array.from(ends.map((_, i) => i % 3)),
            first: Uint32Array.from(first),
            x: Int32Array.from(x),
            y: Int32Array.from(y),
          },
        };
      });
    await fc.assert(
      fc.asyncProperty(city, async (s) => {
        const back = await readStreets(writeStreets(s));
        expect(back.lines).toEqual(s.lines);
        expect(back.joints).toEqual(s.joints);
      }),
      { numRuns: 60 },
    );
  });

  test("lengths are kept to half a metre", async () => {
    const s = small();
    s.lines.metres[0] = Math.fround(40.137);
    const back = await readStreets(writeStreets(s));
    expect(back.lines.metres[0]).toBe(40);
  });

  test("refuses a position that is not on the grid", () => {
    const s = small();
    s.joints.x[0] = 3;
    expect(() => writeStreets(s)).toThrow(RangeError);
  });

  test("the first part alone gives a coarse picture, and tells how many bytes it needs", async () => {
    const bytes = writeStreets(small());
    const end = coarseEnd(bytes.subarray(0, HEADER));
    expect(end).toBeLessThan(bytes.length);
    const coarse = await readCoarse(bytes.subarray(0, end));
    expect(coarse.city).toBe("test");
    expect(coarse.ground.length).toBe(1);
    // only the main road with the bend is a road for the coarse picture
    expect(coarse.roads.first.length).toBe(2);
    expect(coarse.labels.map((l) => l.text)).toEqual(["Seine"]);
  });
});

async function problem(bytes: Uint8Array): Promise<string> {
  try {
    await readStreets(bytes);
  } catch (e) {
    if (e instanceof CityFileError) return e.problem;
    throw e;
  }
  return "read fine";
}

describe("damaged files", () => {
  const good = writeStreets(small());

  test("empty, wrong name, version from the future", async () => {
    expect(await problem(new Uint8Array(0))).toBe("not a city file");
    expect(await problem(new TextEncoder().encode("<html>not found</html>"))).toBe(
      "not a city file",
    );
    const v = good.slice();
    v[4] = 9;
    expect(await problem(v)).toBe("unknown version");
  });

  test("cut anywhere, it says so", async () => {
    for (
      let cut = 0;
      cut < good.length;
      cut += Math.max(1, Math.floor(good.length / 60))
    ) {
      const p = await problem(good.subarray(0, cut));
      expect(["cut short", "not a city file"], `cut at ${cut}`).toContain(p);
    }
  });

  test("any single flipped byte is found", async () => {
    for (let at = 0; at < good.length; at++) {
      const b = good.slice();
      b[at] = b[at]! ^ 0x55;
      expect(await problem(b), `byte ${at}`).not.toBe("read fine");
    }
  });

  test("a header that claims absurd sizes is refused before anything is allocated", async () => {
    const b = good.slice();
    new DataView(b.buffer).setUint32(10, 0xffffffff, true);
    new DataView(b.buffer).setUint32(HEADER - 4, crc32(b.subarray(0, HEADER - 4)), true);
    expect(await problem(b)).toBe("too large");
  });

  test("a part that inflates to more than the header says is refused", async () => {
    const b = good.slice();
    new DataView(b.buffer).setUint32(22, 4, true);
    new DataView(b.buffer).setUint32(HEADER - 4, crc32(b.subarray(0, HEADER - 4)), true);
    expect(await problem(b)).toBe("damaged");
  });

  test("good bytes behind a good checksum that make no sense are malformed, not a hang", async () => {
    const { deflateRawSync } = await import("node:zlib");
    const { assemble } = await import("../../src/city/container.ts");
    const junk = new Uint8Array(500).fill(0xff);
    const part = new Uint8Array(deflateRawSync(junk));
    const file = assemble([part, part], [junk.length, junk.length]);
    expect(await problem(file)).toBe("malformed");
  });
});
