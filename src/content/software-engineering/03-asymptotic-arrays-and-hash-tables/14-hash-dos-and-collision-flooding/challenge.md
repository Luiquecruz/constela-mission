Implement two functions demonstrating Hash DoS collision flooding and keyed-seed mitigation in TypeScript:

1. `seededHash32(key: string, seed: number): number`
   - Rejects non-string `key` or `seed` outside unsigned 32-bit integers `[0, 0xFFFFFFFF]`.
   - Computes UTF-8 FNV-1a starting from `hash = (0x811c9dc5 ^ (seed >>> 0)) >>> 0`, then applies Murmur3 `fmix32` avalanche rounds returning an unsigned 32-bit integer.

2. `simulateHashFlood(keys: string[], config: HashFloodConfig): HashFloodSummary`
   - `config` contains `{ bucketCount, seed: number | null, maxBucketThreshold }`.
   - Validates dense string `keys`, `bucketCount` in `1..100_000`, `maxBucketThreshold >= 1`, and `seed === null` or unsigned 32-bit integer `seed`.
   - Inserts `keys` sequentially into lazy bucket chains:
     - When `seed === null`, routes keys using the vulnerable unseeded UTF-8 additive byte sum `sum(bytes) % bucketCount`.
     - When `seed !== null` (including `seed === 0`), routes keys using `seededHash32(key, seed) % bucketCount`.
     - Scans the bucket linearly: if `key` already exists at `idx`, adds `idx + 1` to `totalComparisons` without duplicating; otherwise adds `bucket.length` comparisons and appends `key`.
   - Returns `{ totalComparisons, maxBucketDepth, degradedBuckets, quadraticRisk }`, where `degradedBuckets` counts buckets with `length > maxBucketThreshold` and `quadraticRisk = degradedBuckets > 0`.
