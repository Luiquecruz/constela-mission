Implement `MarkSweepCollector` in Python modeling iterative cycle-safe Mark-and-Sweep garbage collection:

- **`allocate(self, obj_id: str, size_bytes: int) -> None`**: validate unique non-empty trimmed `obj_id` and integer `1 <= size_bytes <= 100_000_000` (reject `bool`). Objects start unrooted.
- **`add_root(self, obj_id: str) -> None` / `remove_root(self, obj_id: str) -> None`**: validate `obj_id` is currently live; add/remove root pin (idempotent).
- **`add_reference(self, from_id: str, to_id: str) -> None` / `remove_reference(self, from_id: str, to_id: str) -> None`**: validate both IDs exist; add/remove directed edge (idempotent).
- **`collect(self) -> dict`**: mark iteratively via BFS/DFS from `roots` (recording each visited ID in `marked` **before** queueing neighbors), sweep unmarked objects, prune references to swept objects, reset marks cleanly, and return `{"marked_count", "swept_count", "reclaimed_bytes", "live_bytes", "reclaimed_ids"}` with sorted `reclaimed_ids`.
- **`live_ids(self) -> list[str]`**: return lexicographically sorted currently live IDs.
