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

export function simulateRehashing(keys: string[], config: RehashConfig): RehashSummary {
  // TODO: validate inputs, deduplicate keys, rehash past maxLoadFactor, and return summary
  void keys;
  void config;
  return {
    uniqueKeys: 0,
    finalCapacity: 0,
    finalLoadFactor: 0,
    rehashCount: 0,
    totalRehashedEntries: 0,
    maxSingleRehashEntries: 0,
  };
}

export function estimateExpectedProbes(loadFactor: number): ExpectedProbeEstimates {
  // TODO: compute chaining, hit, and miss probe estimates for 0 <= loadFactor < 1
  void loadFactor;
  return {
    chainingAvg: 0,
    linearProbingHitAvg: 0,
    linearProbingMissAvg: 0,
  };
}
