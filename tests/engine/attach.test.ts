import { describe, expect, test } from "vitest";
import { buildNetwork } from "../../src/engine/network.ts";
import { realCity } from "../real.ts";

/** Whether the listed toilet with this id (the start of it) is joined to a street, per city. */
async function joined(name: string, id: string): Promise<boolean> {
  const city = await realCity(name);
  if (!city) throw new Error(`no files for ${name}`);
  const net = buildNetwork(city.streets, city.list);
  const at = net.toilets.findIndex((t) => t.from === "list" && t.id.startsWith(id));
  expect(at, `${id} is on the list`).toBeGreaterThanOrEqual(0);
  return net.joint[at]! >= 0;
}

describe("real cities: where a listed toilet is joined", () => {
  test("Paris: a Sanisette over the covered Canal Saint-Martin is joined to its street", async () => {
    expect(await joined("paris", "paris-sanisette-54-bd-richard-lenoir")).toBe(true);
  });

  test("New York: gas stations on parkways are not joined to the paths across them", async () => {
    expect(await joined("newyork", "nyc-shore-parkway-gas-station")).toBe(false);
    expect(await joined("newyork", "nyc-major-deegan-no-gas-station")).toBe(false);
  });

  test("New York: a library is still joined", async () => {
    expect(await joined("newyork", "nyc-george-bruce-library")).toBe(true);
  });
}, 120_000);
