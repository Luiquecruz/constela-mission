Implement a separate-chaining `ChainingHashTable` class in Python backed by UTF-8 FNV-1a bucket routing:

- `ChainingHashTable(bucket_count: int)`
  - Validates `1 <= bucket_count <= 100_000` (rejecting `bool`).
  - Routes keys with UTF-8 FNV-1a (`fnv1a % bucket_count`).
- `set(key: str, value: str) -> int`
  - Rejects non-`str` key or value.
  - Updates existing key in place (returning `idx + 1` comparisons without growing `size`) or appends `(key, value)` (incrementing `size` and returning prior chain length).
- `get(key: str) -> dict` returning `{"found": bool, "value": str | None, "comparisons": int}`.
- `delete(key: str) -> bool` removing the matching key if present.
- `stats() -> dict` returning `{"size", "bucket_count", "load_factor", "max_chain_length", "non_empty_buckets"}`.
