Keep `resident_tags` ordered from eviction victim (index `0`) to newest (tail), so evicting always pops index `0` and inserting always appends at the end.

---

On a cache hit, `"lru"` removes the hit tag and appends it to the end of `resident_tags`, while `"fifo"` leaves the order untouched.

---

Validate `isinstance(policy, str)` before checking `policy in ("lru", "fifo")` so unhashable inputs like `[]` raise `ValueError` rather than `TypeError`.
