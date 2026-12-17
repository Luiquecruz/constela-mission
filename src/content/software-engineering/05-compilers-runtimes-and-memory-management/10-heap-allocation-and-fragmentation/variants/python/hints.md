Sort free intervals by `offset` so every freed interval checks both its next neighbor (`curr.offset + curr.size == nxt.offset`) and its previous neighbor (`prev.offset + prev.size == curr.offset`).

---

Return `external_fragmentation_ratio = 0.0` when `free_bytes == 0` instead of dividing by zero.

---

Guard `total_bytes`, `alignment_bytes`, `requested_bytes`, and `block_id` against `bool` via `isinstance(v, bool)`.
