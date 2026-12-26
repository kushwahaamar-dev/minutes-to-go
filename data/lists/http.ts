const AGENT = "minutes-to-go/0.1";
const last = new Map<string, number>();

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** One request at a time per host, a second apart, one more try after a refusal. */
export async function get(url: string): Promise<string> {
  const host = new URL(url).host;
  for (let attempt = 0; ; attempt++) {
    const wait = (last.get(host) ?? 0) + 1000 - Date.now();
    if (wait > 0) await sleep(wait);
    last.set(host, Date.now());
    try {
      const res = await fetch(url, {
        headers: { "user-agent": AGENT, "accept-language": "en" },
        signal: AbortSignal.timeout(90_000),
      });
      if (res.ok) return await res.text();
      if (attempt > 0 || (res.status < 429 && res.status !== 408)) {
        throw new Error(`${res.status} from ${host}`);
      }
    } catch (e) {
      if (attempt > 0) throw e;
    }
    await sleep(15_000);
  }
}
