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

export class BloomLruCache {
  constructor(_config: BloomLruConfig, _backingStore: Record<string, string>) {
    throw new Error('Not implemented');
  }

  get(_key: string): CacheLookupResult {
    throw new Error('Not implemented');
  }

  put(_key: string, _value: string): void {
    throw new Error('Not implemented');
  }

  stats(): BloomLruStats {
    throw new Error('Not implemented');
  }
}
