Implement `OpenAddressingTable` in Python supporting `"linear"` and `"robin-hood"` probing with tombstone deletions:

- `OpenAddressingTable(capacity: int, strategy: str = "linear", hash_fn: Callable[[str], int] | None = None)`
  - Validates `1 <= capacity <= 100_000` (rejecting `bool`), `strategy in ("linear", "robin-hood")`.
  - Maps `home = (hash_fn(key) & 0xFFFFFFFF) % capacity` (default UTF-8 FNV-1a).
- `insert(key: str, value: str) -> dict[str, int]` returning `{"probes", "swaps"}`.
- `get(key: str) -> dict` returning `{"found", "value", "probes"}`.
- `delete(key: str) -> bool` marking deleted slots with a tombstone.
- `stats() -> dict[str, int]` returning `{"size", "capacity", "tombstones", "max_probe_distance"}`.
