import { CityFileError } from "../city/index.ts";
import type { CityEngine } from "../core/types.ts";

export type Method = keyof CityEngine;

export interface Request {
  id: number;
  method: Method;
  args: unknown[];
}

export type Reply =
  | { id: number; ok: true; value: unknown }
  | {
      id: number;
      ok: false;
      message: string;
      /** Set when the error is a city file that could not be read: which way. */
      problem?: string | undefined;
    };

/** Anything with the two ends of a message channel: a worker scope, a port, a worker. */
export interface Port {
  postMessage(message: unknown, transfer?: Transferable[]): void;
  addEventListener(type: "message", listener: (event: MessageEvent) => void): void;
}

/** The typed arrays at the top of an answer, which can move to the page instead of being copied. */
function buffersOf(value: unknown): ArrayBuffer[] {
  if (!value || typeof value !== "object") return [];
  const found = new Set<ArrayBuffer>();
  for (const part of Object.values(value)) {
    if (ArrayBuffer.isView(part) && part.buffer instanceof ArrayBuffer)
      found.add(part.buffer);
  }
  return [...found];
}

/** Answers requests on the port with the engine's own answers. */
export function serve(port: Port, engine: CityEngine): void {
  port.addEventListener("message", (event) => {
    const { id, method, args } = event.data as Request;
    const fn = engine[method] as (...a: unknown[]) => Promise<unknown>;
    fn.apply(engine, args).then(
      (value) => {
        // The worker keeps the network it made, so only what is made fresh for one answer moves.
        port.postMessage(
          { id, ok: true, value } satisfies Reply,
          method === "load" ? [] : buffersOf(value),
        );
      },
      (error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        const problem = error instanceof CityFileError ? error.problem : undefined;
        port.postMessage({ id, ok: false, message, problem } satisfies Reply);
      },
    );
  });
}
