import { CityFileError } from "../city/index.ts";

/** What went wrong with a file, in the words the visitor gets. */
export type Problem = "unreachable" | "missing" | "server" | "page" | "cut" | "damaged";

export class LoadProblem extends Error {
  readonly problem: Problem;
  constructor(problem: Problem, detail: string) {
    super(`${problem}: ${detail}`);
    this.name = "LoadProblem";
    this.problem = problem;
  }
}

/** A network that sends nothing for this long has stopped. */
export const STALL_MS = 15_000;

export interface Fetched {
  bytes: Uint8Array;
  /** Set when the saved copy answered because the network did not (see public/sw.js). */
  savedOn: Date | null;
}

export interface Options {
  signal: AbortSignal;
  /** Called with everything received so far, after each piece. */
  onProgress?: (head: Uint8Array) => void;
}

function grow(buffer: Uint8Array<ArrayBuffer>, need: number): Uint8Array<ArrayBuffer> {
  if (need <= buffer.length) return buffer;
  const bigger = new Uint8Array(Math.max(need, buffer.length * 2));
  bigger.set(buffer);
  return bigger;
}

declare global {
  interface Window {
    /** The answers of the files scripts/early.ts started with the page, by address. Each is taken once. */
    __early?: Record<string, Promise<Response | void> | undefined>;
  }
}

/** The file the page started early, if it did: taken once, and null if it did not come. */
function takeEarly(url: string): Promise<Response | void> | undefined {
  const started = globalThis.window?.__early?.[url];
  if (started) delete globalThis.window!.__early![url];
  return started;
}

/** Never answers, and fails when the signal aborts: for a fetch the page started and cannot stop. */
function silence(signal: AbortSignal): Promise<never> {
  return new Promise((_, reject) => {
    if (signal.aborted) reject(signal.reason);
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
}

/** A file's bytes, or a `LoadProblem`. Stops quietly with the signal's reason when the signal aborts. */
export async function getBytes(url: string, options: Options): Promise<Fetched> {
  const stalled = new AbortController();
  const signal = AbortSignal.any([options.signal, stalled.signal]);
  let timer: ReturnType<typeof setTimeout>;
  const alive = () => {
    clearTimeout(timer);
    timer = setTimeout(() => stalled.abort(), STALL_MS);
  };
  const fail = (e: unknown, started: boolean): never => {
    if (options.signal.aborted) throw options.signal.reason;
    throw new LoadProblem(
      started ? "cut" : "unreachable",
      e instanceof Error ? e.message : String(e),
    );
  };
  alive();
  try {
    const early = takeEarly(url);
    const response = await (
      early
        ? Promise.race([early, silence(signal)]).then((r) => r ?? fetch(url, { signal }))
        : fetch(url, { signal })
    ).catch((e) => fail(e, false));
    if (response.status === 404 || response.status === 410)
      throw new LoadProblem("missing", `${response.status} for ${url}`);
    if (!response.ok) throw new LoadProblem("server", `${response.status} for ${url}`);
    if (/html/i.test(response.headers.get("content-type") ?? ""))
      throw new LoadProblem("page", `${url} answered with a web page`);
    const saved = response.headers.get("x-saved-on");
    const expected = Number(response.headers.get("content-length")) || 0;
    const reader = response.body!.getReader();
    // A response the page started early does not know our signal.
    signal.addEventListener("abort", () => void reader.cancel().catch(() => undefined), {
      once: true,
    });
    let buffer = new Uint8Array(expected);
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read().catch((e) => fail(e, true));
      if (done) break;
      alive();
      buffer = grow(buffer, length + value.length);
      buffer.set(value, length);
      length += value.length;
      options.onProgress?.(buffer.subarray(0, length));
    }
    if (expected && length < expected)
      throw new LoadProblem("cut", `${length} of ${expected} bytes of ${url}`);
    return {
      bytes: buffer.subarray(0, length),
      savedOn: saved ? new Date(saved) : null,
    };
  } finally {
    clearTimeout(timer!);
  }
}

/** Puts what a reader said about a file into the same few words. */
export function problemOf(e: unknown): LoadProblem | null {
  if (e instanceof LoadProblem) return e;
  if (e instanceof CityFileError)
    return new LoadProblem(
      e.problem === "not a city file"
        ? "page"
        : e.problem === "cut short"
          ? "cut"
          : "damaged",
      e.message,
    );
  return null;
}
