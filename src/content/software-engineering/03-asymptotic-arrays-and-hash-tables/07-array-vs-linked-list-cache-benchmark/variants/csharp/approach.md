1. Validate `config`, `ItemCount` (`0..100_000`), `LinkedNodeAddresses`, power-of-two `LineSizeBytes`, and positive/non-negative latencies.
2. Share a private helper accepting `Func<int, long>` to simulate streaming line transitions for both traces without allocating a duplicate contiguous array.
3. Compute `SpeedupRatio` with a zero-latency guard and return `LocalityComparison`.
