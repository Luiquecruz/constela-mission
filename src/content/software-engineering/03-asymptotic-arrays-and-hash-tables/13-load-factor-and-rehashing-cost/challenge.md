Implement two functions modeling hash-table load factor thresholds, rehashing overhead, and Knuth probe estimates in TypeScript:

1. `simulateRehashing(keys: string[], config: RehashConfig): RehashSummary`
   - `config` has `{ initialCapacity, maxLoadFactor, growthFactor = 2 }`.
   - Validates dense string `keys`, `initialCapacity` in `1..100_000`, `0 < maxLoadFactor <= 1`, and finite `growthFactor > 1`.
   - Tracks seen unique keys:
     - If `key` was already inserted (duplicate update), skip without changing `size` or triggering a rehash.
     - For a new key: while `(size + 1) / capacity > maxLoadFactor`, grow `capacity = Math.max(capacity + 1, Math.floor(capacity * growthFactor))`, increment `rehashCount`, add `size` to `totalRehashedEntries`, and update `maxSingleRehashEntries`; then increment `size` and record `key`.
   - Returns `{ uniqueKeys: size, finalCapacity: capacity, finalLoadFactor: size / capacity, rehashCount, totalRehashedEntries, maxSingleRehashEntries }`.

2. `estimateExpectedProbes(loadFactor: number): ExpectedProbeEstimates`
   - Validates finite `0 <= loadFactor < 1`.
   - Returns:
     - `chainingAvg = 1 + loadFactor / 2`
     - `linearProbingHitAvg = 0.5 * (1 + 1 / (1 - loadFactor))`
     - `linearProbingMissAvg = 0.5 * (1 + 1 / ((1 - loadFactor) * (1 - loadFactor)))`
