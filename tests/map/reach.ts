import {
  FAR,
  type Moment,
  type Need,
  type Network,
  type Reach,
  type State,
} from "../../src/core/types.ts";

/** A reach worked out the plain way, for tests: the walk from each toilet through the streets. */
export function reachOf(
  network: Network,
  states: State[],
  moment: Moment,
  need: Need,
): Reach {
  const n = network.joints.x.length;
  const adjacency: number[][] = Array.from({ length: n }, () => []);
  const { lines } = network;
  for (let i = 0; i < lines.a.length; i++) {
    adjacency[lines.a[i]].push(i);
    adjacency[lines.b[i]].push(i);
  }
  const spread = (wanted: State) => {
    const dist = new Float64Array(n).fill(Infinity);
    const heap: [number, number][] = [];
    const push = (d: number, j: number) => {
      heap.push([d, j]);
      let k = heap.length - 1;
      while (k > 0 && heap[(k - 1) >> 1][0] > heap[k][0]) {
        [heap[k], heap[(k - 1) >> 1]] = [heap[(k - 1) >> 1], heap[k]];
        k = (k - 1) >> 1;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length > 0) {
        heap[0] = last;
        let k = 0;
        for (;;) {
          let m = k;
          for (const c of [2 * k + 1, 2 * k + 2])
            if (c < heap.length && heap[c][0] < heap[m][0]) m = c;
          if (m === k) break;
          [heap[k], heap[m]] = [heap[m], heap[k]];
          k = m;
        }
      }
      return top;
    };
    states.forEach((s, t) => {
      const j = network.joint[t];
      if (s !== wanted || j < 0 || network.toilets[t].urinalOnly) return;
      const d = network.spur[t];
      if (d < dist[j]) {
        dist[j] = d;
        push(d, j);
      }
    });
    while (heap.length > 0) {
      const [d, j] = pop();
      if (d > dist[j]) continue;
      for (const i of adjacency[j]) {
        const other = lines.a[i] === j ? lines.b[i] : lines.a[i];
        const nd = d + lines.metres[i];
        if (nd < dist[other]) {
          dist[other] = nd;
          push(nd, other);
        }
      }
    }
    return Uint16Array.from(dist, (d) => (d * 10 >= FAR ? FAR : Math.round(d * 10)));
  };
  const open = spread("open");
  const unsure = spread("unsure");
  const reach = need.minutes * 60 * need.pace;
  const metres = { open: 0, unsure: 0, all: 0 };
  for (let i = 0; i < lines.a.length; i++) {
    metres.all += lines.metres[i];
    const ends = (d: Uint16Array) => Math.min(d[lines.a[i]], d[lines.b[i]]) / 10 <= reach;
    if (ends(open)) metres.open += lines.metres[i];
    else if (ends(unsure)) metres.unsure += lines.metres[i];
  }
  const count = { open: 0, unsure: 0, shut: 0, out: 0 };
  for (const s of states) count[s]++;
  return { moment, open, unsure, states, count, metres };
}
