import { expect, test } from "vitest";
import { StreetNamesLater } from "../../src/map/streetNamesLater.ts";
import { realCity } from "../real.ts";
import { createEngine } from "../../src/engine/engine.ts";

test("the street names are worked out only after begin, and a new city before that drops the old one", async () => {
  const city = await realCity("paris");
  if (!city) return;
  const network = await createEngine().load(city.streets, city.list);
  const names = new StreetNamesLater();
  let done = 0;
  names.setCity(network, city.streets.names, () => done++);
  await new Promise((r) => setTimeout(r, 50));
  expect(done).toBe(0);
  names.setCity(network, city.streets.names, () => done++);
  names.begin();
  await new Promise<void>((r) => {
    const wait = () => (done > 0 ? r() : setTimeout(wait, 10));
    wait();
  });
  expect(done).toBe(1);
});
