1. Validate `matrix` (`Rows * Cols <= 100_000`) and `cache` (power-of-two geometry, finite non-negative latencies).
2. Create a helper `Simulate(IReadOnlyList<long> addresses, int setCount, CacheProfileConfig cache)` using `List<long>` LRU buckets per set.
3. Generate row-major and column-major byte addresses via `((long)r * matrix.Cols + c) * matrix.ElementBytes`.
4. Compute `HitRate`, `TotalLatencyNs`, `AmatNs`, and `SpeedupRatio`.
