import { existsSync, readdirSync, readFileSync } from "node:fs";
import type { CityList, Streets } from "../src/core/types.ts";
import { readStreets } from "../src/city/index.ts";

const root = new URL("../", import.meta.url);

/** A city from the files the site serves, or null when there are none for this name. */
export async function realCity(
  name: string,
): Promise<{ streets: Streets; list: CityList } | null> {
  const folder = new URL("public/streets/", root);
  const bin = readdirSync(folder).find(
    (f) => f.startsWith(`${name}.`) && f.endsWith(".bin"),
  );
  const json = new URL(`lists/${name}.json`, root);
  if (!bin || !existsSync(json)) return null;
  return {
    streets: await readStreets(new Uint8Array(readFileSync(new URL(bin, folder)))),
    list: JSON.parse(readFileSync(json, "utf8")) as CityList,
  };
}
