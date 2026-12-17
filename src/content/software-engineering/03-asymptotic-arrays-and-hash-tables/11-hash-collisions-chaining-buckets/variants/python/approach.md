1. Write UTF-8 FNV-1a (`0x811C9DC5`, prime `0x01000193`, `& 0xFFFFFFFF`) to route keys modulo `bucket_count`.
2. Store chains lazily in `_buckets: dict[int, list[list[str]]]` and maintain `_size`.
3. Implement `set`, `get`, `delete`, and `stats` with strict type validation.
