import { describe, expect, it } from "vitest";
import { LINE_KINDS } from "../../src/core/types.ts";
import { streetName } from "../../src/core/streetName.ts";
import { streetsAt } from "../../src/corner/street.ts";
import { createEngine } from "../../src/engine/engine.ts";
import { realCity } from "../real.ts";

describe("the name of a corner", async () => {
  const paris = (await realCity("paris"))!;
  const network = await createEngine().load(paris.streets, paris.list);

  it("is the two streets that meet there, the bigger first", () => {
    const { a, b, name, kind } = network.lines;
    // Corners where a main road and a smaller street with other names meet.
    const at = new Map<number, { name: number; main: boolean }[]>();
    for (let i = 0; i < a.length; i++) {
      if (name[i] === 0) continue;
      for (const j of [a[i]!, b[i]!]) {
        const list = at.get(j) ?? [];
        list.push({ name: name[i]!, main: LINE_KINDS[kind[i]!] === "main" });
        at.set(j, list);
      }
    }
    let checked = 0;
    for (const [joint, lines] of at) {
      const main = lines.find((l) => l.main);
      const other = lines.find((l) => !l.main && l.name !== main?.name);
      if (
        !main ||
        !other ||
        lines.some((l) => l.name !== main.name && l.name !== other.name)
      )
        continue;
      expect(streetsAt(network, paris.streets.names, joint)).toEqual([
        paris.streets.names[main.name],
        paris.streets.names[other.name],
      ]);
      if (++checked === 50) break;
    }
    expect(checked).toBeGreaterThan(10);
  });

  it("is one name where a street has no cross street, and none where nothing is named", () => {
    const { a, name } = network.lines;
    let single = -1;
    for (let i = 0; i < a.length && single < 0; i++)
      if (name[i] !== 0 && streetsAt(network, paris.streets.names, a[i]!).length === 1)
        single = a[i]!;
    expect(single).toBeGreaterThanOrEqual(0);
    expect(streetsAt(network, paris.streets.names, -5)).toEqual([]);
  });
});

describe("the name of a street", () => {
  it("is the first of the names OpenStreetMap lists", () => {
    expect(streetName("164th Drive;MonCrief Court")).toBe("164th Drive");
    expect(streetName("Rue Violet")).toBe("Rue Violet");
    expect(streetName(" Hang Ah Alley ; Pagoda Alley")).toBe("Hang Ah Alley");
  });

  it("is what a corner is called, also where the file has two", async () => {
    const york = (await realCity("newyork"))!;
    const net = await createEngine().load(york.streets, york.list);
    const double = york.streets.names.findIndex((n) => n.includes(";"));
    expect(double).toBeGreaterThan(0);
    const line = net.lines.name.findIndex((n) => n === double);
    const named = streetsAt(net, york.streets.names, net.lines.a[line]!);
    expect(named.some((n) => n.includes(";"))).toBe(false);
  });
});
