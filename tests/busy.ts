/** A fixed piece of work, so that a test that measures time can tell a slow machine from a slow program. */
function work(): number {
  const a = Array.from({ length: 60_000 }, (_, i) => (i * 7919) % 10_007);
  a.sort((x, y) => x - y);
  return a[a.length >> 1]!;
}

/** How long that work takes on a machine with nothing else to do, in ms (the best of forty runs on a laptop that was far from idle). */
const QUIET_MS = 6;

/**
 * How many times slower than a quiet machine this one is right now, never below 1. A test that
 * measures time multiplies its limit by this, so a busy machine does not fail a program that is fine,
 * while a program that became ten times slower still does.
 */
export function busyFactor(): number {
  let best = Infinity;
  for (let i = 0; i < 15; i++) {
    const from = performance.now();
    work();
    best = Math.min(best, performance.now() - from);
  }
  return Math.max(1, best / QUIET_MS);
}
