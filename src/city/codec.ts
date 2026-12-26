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
