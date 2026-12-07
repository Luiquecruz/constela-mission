Implement a compressed `RadixTree` routing map in Python:

- `insert(key: str, value: str) -> None`: rejects non-`str` / empty `key` and non-`str` `value`, splits compressed edges at longest common prefix, updates existing keys in place.
- `get(key: str) -> dict` returning `{"found": bool, "value": str | None}`.
- `longest_prefix_match(path: str) -> dict` returning `{"matched_key": str | None, "value": str | None}`.
- `delete(key: str) -> bool` clearing terminal state, removing leaves, and merging non-terminal single-child chains.
- `stats() -> dict` returning `{"size", "node_count", "compressed_edges"}`.
