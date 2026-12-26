/** Binary min-heap of (key, value) pairs with float keys and int values. */
export class Heap {
  private keys: Float64Array;
  private vals: Int32Array;
  private count = 0;
  /** Key of the entry the last `pop` returned. */
  topKey = 0;

  constructor(capacity = 1024) {
    this.keys = new Float64Array(capacity);
    this.vals = new Int32Array(capacity);
  }

  get size(): number {
    return this.count;
  }

  /** The smallest key, without removing it. */
  peek(): number {
    return this.keys[0];
  }

  clear(): void {
    this.count = 0;
  }

  push(key: number, val: number): void {
    if (this.count === this.keys.length) {
      const keys = new Float64Array(this.count * 2);
      keys.set(this.keys);
      this.keys = keys;
      const vals = new Int32Array(this.count * 2);
      vals.set(this.vals);
      this.vals = vals;
    }
    const { keys, vals } = this;
    let i = this.count++;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (keys[parent] <= key) break;
      keys[i] = keys[parent];
      vals[i] = vals[parent];
      i = parent;
    }
    keys[i] = key;
    vals[i] = val;
  }

  /** Removes the smallest key and returns its value. */
  pop(): number {
    const { keys, vals } = this;
    const top = vals[0];
    this.topKey = keys[0];
    const n = --this.count;
    if (n > 0) {
      const key = keys[n];
      const val = vals[n];
      let i = 0;
      for (;;) {
        let child = 2 * i + 1;
        if (child >= n) break;
        if (child + 1 < n && keys[child + 1] < keys[child]) child++;
        if (keys[child] >= key) break;
        keys[i] = keys[child];
        vals[i] = vals[child];
        i = child;
      }
      keys[i] = key;
      vals[i] = val;
    }
    return top;
  }
}
