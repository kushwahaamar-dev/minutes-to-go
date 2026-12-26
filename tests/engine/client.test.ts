import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { CityFileError, readStreets } from "../../src/city/index.ts";
import { MessageChannel } from "node:worker_threads";
import { createClient, Superseded, type Link } from "../../src/engine/client.ts";
import { createEngine } from "../../src/engine/engine.ts";
import { withOpen } from "../../src/engine/open.ts";
import { serve, type Port } from "../../src/engine/serve.ts";
import { rng } from "../rng.ts";
import { makeTown } from "../town.ts";

function connected() {
  const { port1, port2 } = new MessageChannel();
  serve(port2 as unknown as Port, withOpen(createEngine()));
  port1.start();
  port2.start();
  return {
    client: createClient(port1 as unknown as Link),
    close: () => (port1.close(), port2.close()),
  };
}

test("a worker answers like the engine itself", async () => {
  const town = makeTown(rng(5));
  const direct = createEngine();
  await direct.load(town.streets, town.list);
  const { client, close } = connected();
  const net = await client.load(town.streets, town.list);
  const moment = { date: town.date, minute: town.minute };
  const a = await client.reach(moment, town.need);
  const b = await direct.reach(moment, town.need);
  expect(Array.from(a.open)).toEqual(Array.from(b.open));
  expect(a.count).toEqual(b.count);
  expect(net.toilets.length).toBe(
    town.list.toilets.length + (a.states.length - town.list.toilets.length),
  );
  expect((await client.day(town.date, town.need)).open).toHaveLength(96);
  close();
});

test("a newer reach makes the older ones pointless", async () => {
  const town = makeTown(rng(6));
  const { client, close } = connected();
  await client.load(town.streets, town.list);
  const at = (minute: number) => ({ date: town.date, minute });
  const first = client.reach(at(100), town.need);
  const second = client.reach(at(200), town.need);
  const third = client.reach(at(300), town.need);
  const results = await Promise.allSettled([first, second, third]);
  expect(results[0]!.status).toBe("rejected");
  expect((results[0] as PromiseRejectedResult).reason).toBeInstanceOf(Superseded);
  expect(results[1]!.status).toBe("rejected");
  expect(results[2]!.status).toBe("fulfilled");
  expect(
    (results[2] as PromiseFulfilledResult<{ moment: { minute: number } }>).value.moment
      .minute,
  ).toBe(300);
  close();
});

test("a failure in the engine comes back as an error", async () => {
  const { client, close } = connected();
  await expect(
    client.reach(
      { date: "2027-01-01", minute: 0 },
      { minutes: 5, pace: 1.2, stepFree: false, free: false, baby: false },
    ),
  ).rejects.toThrow(/no city/);
  close();
});

test("a worker reads a city file itself, and says which way a bad one is bad", async () => {
  const folder = new URL("../../public/streets/", import.meta.url);
  const file = readdirSync(folder).find(
    (f) => f.startsWith("lyon.") && f.endsWith(".bin"),
  )!;
  const bytes = () => new Uint8Array(readFileSync(new URL(file, folder)));
  const list = JSON.parse(
    readFileSync(new URL("../../lists/lyon.json", import.meta.url), "utf8"),
  );
  const direct = createEngine();
  const read = await readStreets(bytes());
  const expected = await direct.load(read, list);
  const need = { minutes: 10, pace: 1.2, stepFree: false, free: false, baby: false };
  const { client, close } = connected();
  const { streets, network } = await client.open(bytes(), list);
  expect(network.toilets.length).toBe(expected.toilets.length);
  expect(streets.city).toBe("lyon");
  expect(streets.lines.a.length).toBe(read.lines.a.length);
  expect(network.lines.a.length).toBe(expected.lines.a.length);
  // it can be asked about at once, without a second load
  const reach = await client.reach({ date: "2026-12-23", minute: 840 }, need);
  expect(reach.count.open).toBeGreaterThan(0);

  const cut = bytes().subarray(0, 100);
  const error = await client.open(cut, list).catch((e) => e);
  expect(error).toBeInstanceOf(CityFileError);
  expect(error.problem).toBe("cut short");
  close();
});
