Explicitly test `seed is None` (not `if not seed:`), otherwise a legitimate seed of `0` falls back to the vulnerable unseeded hash.

---

Use a lazy `dict[int, list[str]]` for buckets so large `bucket_count` configurations allocate chains only where keys land.

---

Guard `seed`, `bucket_count`, and `max_bucket_threshold` against `bool` inputs with `isinstance(v, bool)`.
