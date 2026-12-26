/** Douglas-Peucker on x, y pairs. Returns the indexes to keep, both ends included. */
export function simplifyIndexes(
  x: ArrayLike<number>,
  y: ArrayLike<number>,
  tol: number,
): number[] {
  const n = x.length;
  if (n <= 2) return Array.from({ length: n }, (_, i) => i);
  const keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const stack: number[] = [0, n - 1];
  const tol2 = tol * tol;
  while (stack.length) {
    const hi = stack.pop()!;
    const lo = stack.pop()!;
    let worst = -1;
    let at = -1;
    const dx = x[hi]! - x[lo]!;
    const dy = y[hi]! - y[lo]!;
    const len2 = dx * dx + dy * dy;
    for (let i = lo + 1; i < hi; i++) {
      const px = x[i]! - x[lo]!;
      const py = y[i]! - y[lo]!;
      let d2: number;
      if (len2 === 0) d2 = px * px + py * py;
      else {
        const t = Math.max(0, Math.min(1, (px * dx + py * dy) / len2));
        const ex = px - t * dx;
        const ey = py - t * dy;
        d2 = ex * ex + ey * ey;
      }
      if (d2 > worst) {
        worst = d2;
        at = i;
      }
    }
    if (worst > tol2) {
      keep[at] = 1;
      stack.push(lo, at, at, hi);
    }
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(i);
  return out;
}
