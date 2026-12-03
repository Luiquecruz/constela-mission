export interface RehashConfig {
  initialCapacity: number;
  maxLoadFactor: number;
  growthFactor?: number;
}

export interface RehashSummary {
  uniqueKeys: number;
  finalCapacity: number;
  finalLoadFactor: number;
  rehashCount: number;
  totalRehashedEntries: number;
  maxSingleRehashEntries: number;
}

export interface ExpectedProbeEstimates {
  chainingAvg: number;
  linearProbingHitAvg: number;
  linearProbingMissAvg: number;
}

const MAX_CAPACITY = 100_000;

export function simulateRehashing(keys: string[], config: RehashConfig): RehashSummary {
  if (!Array.isArray(keys)) {
    throw new Error('keys must be an array');
  }
  if (!config || typeof config !== 'object') {
    throw new Error('config must be an object');
  }
  const { initialCapacity, maxLoadFactor, growthFactor = 2 } = config;

  if (!Number.isSafeInteger(initialCapacity) || initialCapacity < 1 || initialCapacity > MAX_CAPACITY) {
    throw new Error('initialCapacity must be an integer between 1 and 100,000');
  }
  if (typeof maxLoadFactor !== 'number' || !Number.isFinite(maxLoadFactor) || maxLoadFactor <= 0 || maxLoadFactor > 1) {
    throw new Error('maxLoadFactor must be a finite number in (0, 1]');
  }
  if (typeof growthFactor !== 'number' || !Number.isFinite(growthFactor) || growthFactor <= 1) {
    throw new Error('growthFactor must be a finite number greater than 1');
  }

  const seen = new Set<string>();
  let capacity = initialCapacity;
  let rehashCount = 0;
  let totalRehashedEntries = 0;
  let maxSingleRehashEntries = 0;

  for (let i = 0; i < keys.length; i++) {
    if (!(i in keys) || typeof keys[i] !== 'string') {
      throw new Error('keys must be a dense array of strings');
    }
    const key = keys[i];
    if (seen.has(key)) {
      continue;
    }

    const sizeBefore = seen.size;
    while ((sizeBefore + 1) / capacity > maxLoadFactor) {
      capacity = Math.max(capacity + 1, Math.floor(capacity * growthFactor));
      rehashCount++;
      totalRehashedEntries += sizeBefore;
      if (sizeBefore > maxSingleRehashEntries) {
        maxSingleRehashEntries = sizeBefore;
      }
    }
    seen.add(key);
  }

  return {
    uniqueKeys: seen.size,
    finalCapacity: capacity,
    finalLoadFactor: seen.size / capacity,
    rehashCount,
    totalRehashedEntries,
    maxSingleRehashEntries,
  };
}

export function estimateExpectedProbes(loadFactor: number): ExpectedProbeEstimates {
  if (typeof loadFactor !== 'number' || !Number.isFinite(loadFactor) || loadFactor < 0 || loadFactor >= 1) {
    throw new Error('loadFactor must be a finite number in [0, 1)');
  }
  const gap = 1 - loadFactor;
  return {
    chainingAvg: 1 + loadFactor / 2,
    linearProbingHitAvg: 0.5 * (1 + 1 / gap),
    linearProbingMissAvg: 0.5 * (1 + 1 / (gap * gap)),
  };
}
