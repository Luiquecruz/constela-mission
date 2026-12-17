1. Validate `matrix` dimensions (`rows * cols <= 100,000`), power-of-two `cache` geometry (`cacheSizeBytes >= lineSizeBytes * ways`), and finite non-negative latencies.
2. Write a shared helper `simulateTraversal(addresses, cache)` that initializes `setCount` empty LRU buckets, decodes each address into `(setIndex, tag)`, and updates hits, misses, and per-set LRU order.
3. Generate the row-major address sequence (`r` outer, `c` inner) and column-major address sequence (`c` outer, `r` inner) using `(r * cols + c) * elementBytes`.
4. Compute `hitRate`, `totalLatencyNs`, `amatNs`, and `speedupRatio` (`1` if `rowMajor.totalLatencyNs === 0`, otherwise `colMajor.totalLatencyNs / rowMajor.totalLatencyNs`).
