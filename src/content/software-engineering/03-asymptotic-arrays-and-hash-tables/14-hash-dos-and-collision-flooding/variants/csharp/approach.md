1. Implement `SeededHash32` over `Encoding.UTF8.GetBytes` with `0x811c9dc5u ^ seed` and Murmur3 `fmix32` finalizer.
2. Validate `keys`, `config`, `BucketCount` (`1..100_000`), and `MaxBucketThreshold >= 1`.
3. Track lazy bucket chains in `Dictionary<int, List<string>>`, deduplicating matching keys and computing max depth and degraded buckets.
