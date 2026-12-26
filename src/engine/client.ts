import type { Engine } from "../core/types.ts";
import type { Method, Reply, Request } from "./serve.ts";

/** A reach or here that a newer one of the same kind replaced. The caller can ignore it. */
export class Superseded extends Error {
  constructor() {
    super("a newer call replaced this one");
    this.name = "Superseded";
  }
}

interface Job {
  request: Request;
  resolve: (value: never) => void;
  reject: (error: Error) => void;
}

/** The ends of a worker, or of any port something else serves. */
export interface Link {
  postMessage(message: unknown): void;
  addEventListener(type: "message", listener: (event: MessageEvent) => void): void;
}

/** Only the newest of these is worth answering. */
const REPLACEABLE: Method[] = ["reach", "here"];

/**
 * The engine as the page sees it. Calls go to the worker one at a time, in order. Of the
 * waiting `reach` calls only the newest is kept, and the same for `here`; the others are
 * rejected with `Superseded`, and so is one that was running when a newer one arrived.
 */
export function createClient(
  link: Link = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
): Engine {
  const waiting: Job[] = [];
  let running: Job | undefined;
  const newest = new Map<Method, number>();
  let next = 0;

  const pump = () => {
    if (running || waiting.length === 0) return;
    running = waiting.shift()!;
    link.postMessage(running.request);
  };

  link.addEventListener("message", (event) => {
    const reply = event.data as Reply;
    const job = running;
    if (!job || job.request.id !== reply.id) return;
    running = undefined;
    if (
      REPLACEABLE.includes(job.request.method) &&
      newest.get(job.request.method) !== job.request.id
    ) {
      job.reject(new Superseded());
    } else if (reply.ok) job.resolve(reply.value as never);
    else job.reject(new Error(reply.message));
    pump();
  });

  const call = (method: Method, args: unknown[]) =>
    new Promise<never>((resolve, reject) => {
      const id = ++next;
      if (REPLACEABLE.includes(method)) {
        newest.set(method, id);
        for (let i = waiting.length - 1; i >= 0; i--) {
          if (waiting[i]!.request.method !== method) continue;
          waiting[i]!.reject(new Superseded());
          waiting.splice(i, 1);
        }
      }
      waiting.push({ request: { id, method, args }, resolve, reject });
      pump();
    });

  const methods: Method[] = ["load", "reach", "day", "here", "path"];
  return Object.fromEntries(
    methods.map((m) => [m, (...args: unknown[]) => call(m, args)]),
  ) as unknown as Engine;
}
