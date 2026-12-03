export interface BloomParams {
  bitCount: number;
  hashCount: number;
}

const MAX_BITS = 1_000_000;
const MAX_HASHES = 16;
const MAX_EXPECTED_ITEMS = 10_000_000;
const encoder = new TextEncoder();

function fnv1a32Seeded(bytes: Uint8Array, seed: number): number {
  let h = (0x811c9dc5 ^ (seed >>> 0)) >>> 0;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function fmix32(value: number): number {
  let h = value >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

export class BloomFilter {
  private readonly bitCount: number;
  private readonly hashCount: number;
  private readonly bytes: Uint8Array;
  private setBits = 0;
  private insertedCount = 0;

  constructor(bitCount: number, hashCount: number) {
    if (!Number.isSafeInteger(bitCount) || bitCount < 8 || bitCount > MAX_BITS) {
      throw new Error('bitCount must be an integer between 8 and 1,000,000');
    }
    if (!Number.isSafeInteger(hashCount) || hashCount < 1 || hashCount > MAX_HASHES) {
      throw new Error('hashCount must be an integer between 1 and 16');
    }
    this.bitCount = bitCount;
    this.hashCount = hashCount;
    this.bytes = new Uint8Array(Math.ceil(bitCount / 8));
  }

  private pairHashes(key: string): [number, number] {
    if (typeof key !== 'string') {
      throw new Error('key must be a string');
    }
    const raw = encoder.encode(key);
    const h1 = fmix32(fnv1a32Seeded(raw, 0));
    const h2 = (fmix32(fnv1a32Seeded(raw, 0x9e3779b9)) | 1) >>> 0;
    return [h1, h2];
  }

  add(key: string): void {
    const [h1, h2] = this.pairHashes(key);
    for (let i = 0; i < this.hashCount; i++) {
      const bitIdx = (h1 + i * h2) % this.bitCount;
      const byteIdx = Math.floor(bitIdx / 8);
      const mask = 1 << (bitIdx % 8);
      if ((this.bytes[byteIdx] & mask) === 0) {
        this.bytes[byteIdx] |= mask;
        this.setBits++;
      }
    }
    this.insertedCount++;
  }

  mightContain(key: string): boolean {
    const [h1, h2] = this.pairHashes(key);
    for (let i = 0; i < this.hashCount; i++) {
      const bitIdx = (h1 + i * h2) % this.bitCount;
      const byteIdx = Math.floor(bitIdx / 8);
      const mask = 1 << (bitIdx % 8);
      if ((this.bytes[byteIdx] & mask) === 0) {
        return false;
      }
    }
    return true;
  }

  fillRatio(): number {
    return this.setBits / this.bitCount;
  }

  estimatedFalsePositiveRate(): number {
    if (this.insertedCount === 0) {
      return 0;
    }
    return Math.pow(1 - Math.exp((-this.hashCount * this.insertedCount) / this.bitCount), this.hashCount);
  }
}

export function optimalBloomParams(expectedItems: number, targetFpRate: number): BloomParams {
  if (!Number.isSafeInteger(expectedItems) || expectedItems < 1 || expectedItems > MAX_EXPECTED_ITEMS) {
    throw new Error('expectedItems must be an integer between 1 and 10,000,000');
  }
  if (typeof targetFpRate !== 'number' || !Number.isFinite(targetFpRate) || targetFpRate <= 0 || targetFpRate >= 1) {
    throw new Error('targetFpRate must be a finite number in (0, 1)');
  }
  const bitCount = Math.max(8, Math.ceil(-(expectedItems * Math.log(targetFpRate)) / (Math.LN2 * Math.LN2)));
  const hashCount = Math.max(1, Math.min(MAX_HASHES, Math.round((bitCount / expectedItems) * Math.LN2)));
  return { bitCount, hashCount };
}
