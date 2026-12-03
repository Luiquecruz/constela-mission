export type ProbingStrategy = 'linear' | 'robin-hood';

export interface InsertResult {
  probes: number;
  swaps: number;
}

export interface LookupResult {
  found: boolean;
  value: string | null;
  probes: number;
}

export interface TableStats {
  size: number;
  capacity: number;
  tombstones: number;
  maxProbeDistance: number;
}

export class OpenAddressingTable {
  constructor(
    capacity: number,
    strategy: ProbingStrategy = 'linear',
    hashFn?: (key: string) => number,
  ) {
    // TODO: validate capacity (1..100_000) and strategy and initialize storage
    void capacity;
    void strategy;
    void hashFn;
  }

  insert(key: string, value: string): InsertResult {
    // TODO: upsert key using linear probing or robin-hood swapping with tombstone reuse
    void key;
    void value;
    return { probes: 0, swaps: 0 };
  }

  get(key: string): LookupResult {
    // TODO: probe from home skipping tombstones and stopping at EMPTY or robin-hood early bound
    void key;
    return { found: false, value: null, probes: 0 };
  }

  delete(key: string): boolean {
    // TODO: mark matching slot as tombstone instead of EMPTY
    void key;
    return false;
  }

  stats(): TableStats {
    // TODO: compute size, capacity, tombstones, and maxProbeDistance
    return { size: 0, capacity: 0, tombstones: 0, maxProbeDistance: 0 };
  }
}
