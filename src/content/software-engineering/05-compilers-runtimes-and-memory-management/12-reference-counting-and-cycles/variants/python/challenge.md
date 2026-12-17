Implement `RefCountHeap` in Python simulating deterministic reference counting, cascading reclamation, and cycle leak detection:

- **`allocate(self, obj_id: str, size_bytes: int) -> None`**: validate non-empty unique `obj_id` and integer `1 <= size_bytes <= 100_000_000` (reject `bool`), setting `root_refs = 1`, `ref_count = 1`.
- **`add_edge(self, from_id: str, to_id: str) -> None`**: validate both IDs exist; add unique directed edge `from_id -> to_id` and increment `to_id`'s `ref_count` (idempotent if already present).
- **`remove_edge(self, from_id: str, to_id: str) -> int`**: validate both IDs and edge exist; remove edge, decrement `to_id`, cascade-free any `ref_count == 0` nodes and their outgoing edges, and return reclaimed count.
- **`release_root(self, obj_id: str) -> int`**: validate `obj_id` exists and `root_refs > 0`; decrement `root_refs` and `ref_count`, cascade-free if `0`, and return reclaimed count.
- **`detect_leaked_cycles(self) -> list[str]`**: BFS/DFS from all `root_refs > 0` objects; return sorted unreachable live IDs.
- **`stats(self) -> dict`**: return `{"live_count", "reclaimed_count", "live_bytes", "leaked_cycle_ids", "leaked_bytes"}`.
