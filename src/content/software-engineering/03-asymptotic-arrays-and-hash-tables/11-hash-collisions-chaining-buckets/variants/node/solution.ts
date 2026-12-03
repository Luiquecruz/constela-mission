export interface ChainingLookupResult {
  found: boolean;
  value: string | null;
  comparisons: number;
}

export interface ChainingStats {
  size: number;
  bucketCount: number;
  loadFactor: number;
  maxChainLength: number;
  nonEmptyBuckets: number;
}

interface Entry {
  key: string;
  value: string;
}

const MAX_BUCKETS = 100_000;
const encoder = new TextEncoder();

function fnv1a32(key: string): number {
  let hash = 0x811c9dc5;
  const bytes = encoder.encode(key);
  for (let i = 0; i < bytes.length; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export class ChainingHashTable {
  private readonly bucketCount: number;
  private readonly buckets = new Map<number, Entry[]>();
  private _size = 0;

  constructor(bucketCount: number) {
    if (!Number.isSafeInteger(bucketCount) || bucketCount < 1 || bucketCount > MAX_BUCKETS) {
      throw new Error('bucketCount must be an integer between 1 and 100,000');
    }
    this.bucketCount = bucketCount;
  }

  private bucketIndex(key: string): number {
    if (typeof key !== 'string') {
      throw new Error('key must be a string');
    }
    return fnv1a32(key) % this.bucketCount;
  }

  set(key: string, value: string): number {
    const idx = this.bucketIndex(key);
    if (typeof value !== 'string') {
      throw new Error('value must be a string');
    }

    let chain = this.buckets.get(idx);
    if (!chain) {
      chain = [{ key, value }];
      this.buckets.set(idx, chain);
      this._size++;
      return 0;
    }

    for (let i = 0; i < chain.length; i++) {
      if (chain[i].key === key) {
        chain[i].value = value;
        return i + 1;
      }
    }

    const comparisons = chain.length;
    chain.push({ key, value });
    this._size++;
    return comparisons;
  }

  get(key: string): ChainingLookupResult {
    const idx = this.bucketIndex(key);
    const chain = this.buckets.get(idx);
    if (!chain) {
      return { found: false, value: null, comparisons: 0 };
    }

    for (let i = 0; i < chain.length; i++) {
      if (chain[i].key === key) {
        return { found: true, value: chain[i].value, comparisons: i + 1 };
      }
    }
    return { found: false, value: null, comparisons: chain.length };
  }

  delete(key: string): boolean {
    const idx = this.bucketIndex(key);
    const chain = this.buckets.get(idx);
    if (!chain) {
      return false;
    }

    for (let i = 0; i < chain.length; i++) {
      if (chain[i].key === key) {
        chain.splice(i, 1);
        if (chain.length === 0) {
          this.buckets.delete(idx);
        }
        this._size--;
        return true;
      }
    }
    return false;
  }

  stats(): ChainingStats {
    let maxChainLength = 0;
    for (const chain of this.buckets.values()) {
      if (chain.length > maxChainLength) {
        maxChainLength = chain.length;
      }
    }

    return {
      size: this._size,
      bucketCount: this.bucketCount,
      loadFactor: this._size / this.bucketCount,
      maxChainLength,
      nonEmptyBuckets: this.buckets.size,
    };
  }
}
