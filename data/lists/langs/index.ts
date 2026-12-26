import type { LangDef } from "../hours.ts";

/** Languages added to the reader, one file each. */
export const MORE_LANGS: Record<string, LangDef> = {};
import { ita } from "./ita.ts";
MORE_LANGS.ita = ita;
