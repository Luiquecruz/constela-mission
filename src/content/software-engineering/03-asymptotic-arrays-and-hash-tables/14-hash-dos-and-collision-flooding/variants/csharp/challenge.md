Implement `HashDosDefense` and its config/summary records in C#:

- `HashFloodConfig(int BucketCount, uint? Seed, int MaxBucketThreshold)`
- `HashFloodSummary(long TotalComparisons, int MaxBucketDepth, int DegradedBuckets, bool QuadraticRisk)`
- `uint HashDosDefense.SeededHash32(string key, uint seed)`: UTF-8 FNV-1a seeded from `0x811c9dc5u ^ seed` followed by Murmur3 `fmix32` avalanche (`unchecked` `uint`).
- `HashFloodSummary HashDosDefense.SimulateHashFlood(IReadOnlyList<string> keys, HashFloodConfig config)`:
  - Rejects `null` `keys`, `null` `config`, `null` key entries (`ArgumentNullException`), `BucketCount` outside `1..100_000`, or `MaxBucketThreshold < 1` (`ArgumentOutOfRangeException`).
  - Routes keys using unseeded UTF-8 byte sum `% BucketCount` when `Seed is null`, or `SeededHash32(key, Seed.Value) % (uint)BucketCount` when `Seed` is specified (including `0u`).
  - Scans each target bucket linearly: if `key` already exists at 0-based index `idx`, adds `idx + 1` to `TotalComparisons` without appending a duplicate; otherwise adds `bucket.Count` and appends `key`.
  - Reports `DegradedBuckets` as the count of buckets strictly exceeding `MaxBucketThreshold` (`chain.Count > MaxBucketThreshold`) and `QuadraticRisk = DegradedBuckets > 0`.
