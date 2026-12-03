Implement `HashDosDefense` and its config/summary records in C#:

- `HashFloodConfig(int BucketCount, uint? Seed, int MaxBucketThreshold)`
- `HashFloodSummary(long TotalComparisons, int MaxBucketDepth, int DegradedBuckets, bool QuadraticRisk)`
- `uint HashDosDefense.SeededHash32(string key, uint seed)`: UTF-8 FNV-1a seeded from `0x811c9dc5u ^ seed` followed by Murmur3 `fmix32` avalanche (`unchecked` `uint`).
- `HashFloodSummary HashDosDefense.SimulateHashFlood(IReadOnlyList<string> keys, HashFloodConfig config)`: uses unseeded UTF-8 byte sum `% BucketCount` when `Seed is null`, or `SeededHash32(key, Seed.Value) % (uint)BucketCount` when `Seed` is specified (including `0u`).
