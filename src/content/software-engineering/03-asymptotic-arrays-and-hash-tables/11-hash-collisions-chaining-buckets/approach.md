1. Implement deterministic unsigned 32-bit UTF-8 `fnv1a32` mapping keys modulo `bucketCount`.
2. Back buckets lazily via `Map<number, Array<{ key: string; value: string }>>` after validating `1 <= bucketCount <= 100_000`.
3. Implement in-place update detection on `set`, `get` comparison counting, `delete` cleanup, and `stats` summary metrics.
