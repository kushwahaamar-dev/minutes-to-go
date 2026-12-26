import { existsSync, readFileSync } from "node:fs";
import type { CityList, Streets } from "../src/core/types.ts";

const SHARED = "/tmp/work/tmp/mtg";
const READER =
  "/tmp/work/work/mtg-streets/src/city/index.ts";

/** A city built by the other parts, or null when its files are not there yet. */
export async function realCity(
  name: string,
  file = name,
): Promise<{ streets: Streets; list: CityList } | null> {
  const bin = `${SHARED}/streets/${file}.bin`;
  const json = `${SHARED}/lists/${name}.json`;
  if (!existsSync(bin) || !existsSync(json) || !existsSync(READER)) return null;
  const { readStreets } = (await import(/* @vite-ignore */ READER)) as {
    readStreets(bytes: Uint8Array): Promise<Streets>;
  };
  return {
    streets: await readStreets(new Uint8Array(readFileSync(bin))),
    list: JSON.parse(readFileSync(json, "utf8")) as CityList,
  };
}
