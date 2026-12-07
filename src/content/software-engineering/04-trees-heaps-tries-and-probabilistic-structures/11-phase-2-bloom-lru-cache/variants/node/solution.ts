export interface BloomLruConfig {
  capacity: number;
  bitCount: number;
  hashCount: number;
}

export type LookupSource = 'lru' | 'bloom-reject' | 'store' | 'false-positive-miss';

export interface CacheLookupResult {
  found: boolean;
  value: string | null;
  source: LookupSource;
}

export interface BloomLruStats {
  lruSize: number;
  capacity: number;
  lruHits: number;
  bloomRejects: number;
  storeReads: number;
  falsePositives: number;
  evictions: number;
}

const MAX_CAPACITY = 100_000;
const MAX_BITS = 1_000_000;
const MAX_HASHES = 16;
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

export class BloomLruCache {
  private readonly capacity: number;
  private readonly bitCount: number;
  private readonly hashCount: number;
  private readonly bloomBytes: Uint8Array;
  private readonly store = new Map<string, string>();
  private readonly lru = new Map<string, string>();

  private lruHits = 0;
  private bloomRejects = 0;
  private storeReads = 0;
  private falsePositives = 0;
  private evictions = 0;

  constructor(config: BloomLruConfig, backingStore: Record<string, string>) {
    if (!config || typeof config !== 'object') {
      throw new Error('config must be an object');
    }
    const { capacity, bitCount, hashCount } = config;
    if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > MAX_CAPACITY) {
      throw new Error('capacity must be an integer between 1 and 100,000');
    }
    if (!Number.isSafeInteger(bitCount) || bitCount < 8 || bitCount > MAX_BITS) {
      throw new Error('bitCount must be an integer between 8 and 1,000,000');
    }
    if (!Number.isSafeInteger(hashCount) || hashCount < 1 || hashCount > MAX_HASHES) {
      throw new Error('hashCount must be an integer between 1 and 16');
    }
    if (!backingStore || typeof backingStore !== 'object' || Array.isArray(backingStore)) {
      throw new Error('backingStore must be a plain key-value object');
    }

    this.capacity = capacity;
    this.bitCount = bitCount;
    this.hashCount = hashCount;
    this.bloomBytes = new Uint8Array(Math.ceil(bitCount / 8));

    for (const [k, v] of Object.entries(backingStore)) {
      if (typeof v !== 'string') {
        throw new Error('backingStore values must be strings');
      }
      this.store.set(k, v);
      this.bloomAdd(k);
    }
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

  private bloomAdd(key: string): void {
    const [h1, h2] = this.pairHashes(key);
    for (let i = 0; i < this.hashCount; i++) {
      const bitIndex = (h1 + i * h2) % this.bitCount;
      this.bloomBytes[bitIndex >> 3] |= 1 << (bitIndex & 7);
    }
  }

  private bloomMightContain(key: string): boolean {
    const [h1, h2] = this.pairHashes(key);
    for (let i = 0; i < this.hashCount; i++) {
      const bitIndex = (h1 + i * h2) % this.bitCount;
      if ((this.bloomBytes[bitIndex >> 3] & (1 << (bitIndex & 7))) === 0) {
        return false;
      }
    }
    return true;
  }

  private upsertLru(key: string, value: string): void {
    if (this.lru.has(key)) {
      this.lru.delete(key);
      this.lru.set(key, value);
      return;
    }
    if (this.lru.size >= this.capacity) {
      const oldestKey = this.lru.keys().next().value;
      if (oldestKey !== undefined) {
        this.lru.delete(oldestKey);
        this.evictions++;
      }
    }
    this.lru.set(key, value);
  }

  get(key: string): CacheLookupResult {
    if (typeof key !== 'string') {
      throw new Error('key must be a string');
    }

    const cached = this.lru.get(key);
    if (cached !== undefined) {
      this.lru.delete(key);
      this.lru.set(key, cached);
      this.lruHits++;
      return { found: true, value: cached, source: 'lru' };
    }

    if (!this.bloomMightContain(key)) {
      this.bloomRejects++;
      return { found: false, value: null, source: 'bloom-reject' };
    }

    this.storeReads++;
    const stored = this.store.get(key);
    if (stored !== undefined) {
      this.upsertLru(key, stored);
      return { found: true, value: stored, source: 'store' };
    }

    this.falsePositives++;
    return { found: false, value: null, source: 'false-positive-miss' };
  }

  put(key: string, value: string): void {
    if (typeof key !== 'string' || typeof value !== 'string') {
      throw new Error('key and value must be strings');
    }
    this.store.set(key, value);
    this.bloomAdd(key);
    this.upsertLru(key, value);
  }

  stats(): BloomLruStats {
    return {
      lruSize: this.lru.size,
      capacity: this.capacity,
      lruHits: this.lruHits,
      bloomRejects: this.bloomRejects,
      storeReads: this.storeReads,
      falsePositives: this.falsePositives,
      evictions: this.evictions,
    };
  }
}
