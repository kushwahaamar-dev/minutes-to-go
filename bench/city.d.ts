declare module "@city" {
  import type { Streets } from "../src/core/types.ts";
  export function readStreets(bytes: Uint8Array): Promise<Streets>;
}
