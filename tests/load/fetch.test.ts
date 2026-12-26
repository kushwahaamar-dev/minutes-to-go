import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getBytes, LoadProblem, STALL_MS } from "../../src/load/fetch.ts";

const bytes = (n: number) => new Uint8Array(n).fill(7);

/** A body that gives `pieces` and then ends, fails or stays silent. */
function body(pieces: Uint8Array[], then: "end" | "fail" | "hang") {
  let i = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (i < pieces.length) return controller.enqueue(pieces[i++]);
      if (then === "end") return controller.close();
      if (then === "fail") return controller.error(new TypeError("network error"));
      return new Promise(() => undefined);
    },
  });
}

function answer(init: {
  status?: number;
  type?: string;
  length?: number;
  saved?: string;
  stream?: ReadableStream<Uint8Array>;
}) {
  const headers = new Headers({
    "content-type": init.type ?? "application/octet-stream",
  });
  if (init.length !== undefined) headers.set("content-length", String(init.length));
  if (init.saved) headers.set("x-saved-on", init.saved);
  return new Response(init.stream ?? body([bytes(4)], "end"), {
    status: init.status ?? 200,
    headers,
  });
}

const run = (signal = new AbortController().signal) =>
  getBytes("/streets/x.bin", { signal });
const problem = async (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e) => (e instanceof LoadProblem ? e.problem : e),
  );

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("a file that comes wrong", () => {
  it("reads a whole file", async () => {
    vi.stubGlobal("fetch", async () =>
      answer({ length: 8, stream: body([bytes(5), bytes(3)], "end") }),
    );
    expect((await run()).bytes).toHaveLength(8);
  });

  it("reads a whole file whose size is not announced", async () => {
    vi.stubGlobal("fetch", async () =>
      answer({ stream: body([bytes(5), bytes(3)], "end") }),
    );
    expect((await run()).bytes).toHaveLength(8);
  });

  it("says missing for 404, server for 500", async () => {
    vi.stubGlobal("fetch", async () => answer({ status: 404 }));
    expect(await problem(run())).toBe("missing");
    vi.stubGlobal("fetch", async () => answer({ status: 500 }));
    expect(await problem(run())).toBe("server");
    vi.stubGlobal("fetch", async () => answer({ status: 503 }));
    expect(await problem(run())).toBe("server");
  });

  it("says page when a web page comes where a file should be", async () => {
    vi.stubGlobal("fetch", async () => answer({ type: "text/html; charset=utf-8" }));
    expect(await problem(run())).toBe("page");
  });

  it("says unreachable when there is no network at all", async () => {
    vi.stubGlobal("fetch", async () => Promise.reject(new TypeError("Failed to fetch")));
    expect(await problem(run())).toBe("unreachable");
  });

  it("says cut when the network stops half way", async () => {
    vi.stubGlobal("fetch", async () =>
      answer({ length: 100, stream: body([bytes(40)], "fail") }),
    );
    expect(await problem(run())).toBe("cut");
  });

  it("says cut when the file ends before its announced size", async () => {
    vi.stubGlobal("fetch", async () =>
      answer({ length: 100, stream: body([bytes(40)], "end") }),
    );
    expect(await problem(run())).toBe("cut");
  });

  it("says cut when nothing arrives for too long", async () => {
    vi.stubGlobal("fetch", (_url: string, init: RequestInit) => {
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(bytes(10));
          init.signal!.addEventListener("abort", () =>
            controller.error(new Error("aborted")),
          );
        },
      });
      return Promise.resolve(answer({ length: 100, stream }));
    });
    const result = problem(run());
    await vi.advanceTimersByTimeAsync(STALL_MS + 10);
    expect(await result).toBe("cut");
  });

  it("says unreachable when the server never answers", async () => {
    vi.stubGlobal(
      "fetch",
      (_url: string, init: RequestInit) =>
        new Promise((_, reject) =>
          init.signal!.addEventListener("abort", () => reject(new Error("aborted"))),
        ),
    );
    const result = problem(run());
    await vi.advanceTimersByTimeAsync(STALL_MS + 10);
    expect(await result).toBe("unreachable");
  });

  it("stays quiet when the visitor left: the abort is not a problem", async () => {
    const left = new AbortController();
    vi.stubGlobal(
      "fetch",
      (_url: string, init: RequestInit) =>
        new Promise((_, reject) =>
          init.signal!.addEventListener("abort", () => reject(new Error("aborted"))),
        ),
    );
    const result = problem(run(left.signal));
    left.abort(new DOMException("left", "AbortError"));
    expect(await result).toMatchObject({ name: "AbortError" });
  });

  it("tells when the answer is a copy saved on this device", async () => {
    vi.stubGlobal("fetch", async () =>
      answer({ saved: "Wed, 23 Dec 2026 10:00:00 GMT" }),
    );
    expect((await run()).savedOn?.toISOString()).toBe("2026-12-23T10:00:00.000Z");
  });

  it("gives the head of the file as it comes", async () => {
    vi.stubGlobal("fetch", async () =>
      answer({ length: 8, stream: body([bytes(5), bytes(3)], "end") }),
    );
    const seen: number[] = [];
    await getBytes("/x", {
      signal: new AbortController().signal,
      onProgress: (h) => seen.push(h.length),
    });
    expect(seen).toEqual([5, 8]);
  });
});
