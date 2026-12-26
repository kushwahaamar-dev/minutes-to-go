/** Byte-level pieces shared by the writer and the reader of the city file. */

export type CityFileProblem =
  | "not a city file"
  | "unknown version"
  | "cut short"
  | "damaged"
  | "too large"
  | "malformed";

export class CityFileError extends Error {
  readonly problem: CityFileProblem;
  constructor(problem: CityFileProblem, detail: string) {
    super(`City file unusable (${problem}): ${detail}`);
    this.name = "CityFileError";
    this.problem = problem;
  }
}

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]!) & 255]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export class Writer {
  private buf = new Uint8Array(1 << 16);
  length = 0;

  private room(n: number): void {
    if (this.length + n <= this.buf.length) return;
    const bigger = new Uint8Array(Math.max(this.buf.length * 2, this.length + n));
    bigger.set(this.buf);
    this.buf = bigger;
  }

  u8(v: number): void {
    this.room(1);
    this.buf[this.length++] = v;
  }

  /** Whole numbers from 0 to 2^53, seven bits at a time. */
  varint(v: number): void {
    if (!Number.isSafeInteger(v) || v < 0)
      throw new RangeError(`cannot write ${v} as a count`);
    while (v >= 128) {
      this.u8((v % 128) | 128);
      v = Math.floor(v / 128);
    }
    this.u8(v);
  }

  /** Whole numbers of either sign, small ones short. */
  signed(v: number): void {
    if (!Number.isSafeInteger(v) || Math.abs(v) > 2 ** 51)
      throw new RangeError(`cannot write ${v}`);
    this.varint(v >= 0 ? v * 2 : -v * 2 - 1);
  }

  text(s: string): void {
    const b = new TextEncoder().encode(s);
    this.varint(b.length);
    this.room(b.length);
    this.buf.set(b, this.length);
    this.length += b.length;
  }

  raw(b: Uint8Array): void {
    this.room(b.length);
    this.buf.set(b, this.length);
    this.length += b.length;
  }

  bytes(): Uint8Array {
    return this.buf.subarray(0, this.length);
  }
}

/** Reads what Writer wrote. Anything that runs past the end is a CityFileError, never an endless loop. */
export class Reader {
  at = 0;
  readonly bytes: Uint8Array;
  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
  }

  get left(): number {
    return this.bytes.length - this.at;
  }

  u8(): number {
    if (this.at >= this.bytes.length)
      throw new CityFileError("cut short", "ran out of bytes");
    return this.bytes[this.at++]!;
  }

  varint(): number {
    let v = 0;
    let scale = 1;
    for (let i = 0; i < 8; i++) {
      const b = this.u8();
      v += (b & 127) * scale;
      if (b < 128) return v;
      scale *= 128;
    }
    throw new CityFileError("malformed", "a number is too long");
  }

  signed(): number {
    const v = this.varint();
    return v % 2 === 0 ? v / 2 : -(v + 1) / 2;
  }

  /** A count of things that each take at least `each` more bytes: it cannot be larger than what is left. */
  count(each = 1): number {
    const n = this.varint();
    if (n * each > this.left)
      throw new CityFileError("malformed", `a count of ${n} does not fit`);
    return n;
  }

  text(): string {
    const n = this.count();
    const s = new TextDecoder("utf-8", { fatal: true }).decode(
      this.bytes.subarray(this.at, this.at + n),
    );
    this.at += n;
    return s;
  }
}

const ESCAPE = 24;
const BLOCK = 256;

/**
 * Writes whole numbers that are mostly small with Rice codes: per block of 256, a
 * shift k, then each number as its top part in unary and its low k bits. Close to
 * the best a byte-oriented compressor can reach on steps between neighbours,
 * and a good deal better than varints.
 */
export function riceWrite(out: Writer, values: ArrayLike<number>): void {
  const bytes: number[] = [];
  let cur = 0;
  let have = 0;
  const bit = (b: number) => {
    cur = (cur << 1) | b;
    if (++have === 8) {
      bytes.push(cur);
      cur = 0;
      have = 0;
    }
  };
  const bits = (v: number, n: number) => {
    for (let i = n - 1; i >= 0; i--) bit(Math.floor(v / 2 ** i) % 2);
  };
  for (let from = 0; from < values.length; from += BLOCK) {
    const to = Math.min(values.length, from + BLOCK);
    let best = 0;
    let cost = Infinity;
    for (let k = 0; k <= 30; k++) {
      let c = 0;
      for (let i = from; i < to; i++)
        c += Math.min(ESCAPE + 40, Math.floor(values[i]! / 2 ** k)) + 1 + k;
      if (c < cost) {
        cost = c;
        best = k;
      }
    }
    bits(best, 5);
    for (let i = from; i < to; i++) {
      const v = values[i]!;
      if (!Number.isSafeInteger(v) || v < 0 || v >= 2 ** 40)
        throw new RangeError(`cannot write ${v}`);
      const q = Math.floor(v / 2 ** best);
      if (q < ESCAPE) {
        for (let j = 0; j < q; j++) bit(1);
        bit(0);
        bits(v - q * 2 ** best, best);
      } else {
        for (let j = 0; j < ESCAPE; j++) bit(1);
        bits(v, 40);
      }
    }
  }
  while (have !== 0) bit(0);
  out.varint(bytes.length);
  out.raw(Uint8Array.from(bytes));
}

/** Reads `n` numbers written by riceWrite. */
export function riceRead(r: Reader, n: number): Float64Array {
  const size = r.count();
  const data = r.bytes.subarray(r.at, r.at + size);
  r.at += size;
  const out = new Float64Array(n);
  let at = 0;
  let have = 0;
  const bit = (): number => {
    if (at >= data.length) throw new CityFileError("cut short", "ran out of bits");
    const b = (data[at]! >> (7 - have)) & 1;
    if (++have === 8) {
      have = 0;
      at++;
    }
    return b;
  };
  const bits = (m: number): number => {
    let v = 0;
    for (let i = 0; i < m; i++) v = v * 2 + bit();
    return v;
  };
  for (let from = 0; from < n; from += BLOCK) {
    const k = bits(5);
    if (k > 30) throw new CityFileError("malformed", "shift out of range");
    for (let i = from; i < Math.min(n, from + BLOCK); i++) {
      let q = 0;
      while (q < ESCAPE && bit() === 1) q++;
      out[i] = q < ESCAPE ? q * 2 ** k + bits(k) : bits(40);
    }
  }
  return out;
}

export const zigzag = (v: number): number => (v >= 0 ? v * 2 : -v * 2 - 1);
export const unzigzag = (v: number): number => (v % 2 === 0 ? v / 2 : -(v + 1) / 2);
