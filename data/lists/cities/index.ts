import type { Adapter } from "../adapter.ts";
import { newyork } from "./newyork.ts";
import { paris } from "./paris.ts";

export const ADAPTERS: Record<string, Adapter> = { newyork, paris };
