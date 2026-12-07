Compute `set_count = cache_size_bytes // (line_size_bytes * ways)`, then derive `offset`, `set_index`, and `tag` in sequence from `address` and `line_index`.

---

Always reject `isinstance(value, bool)` before `isinstance(value, int)` and check power-of-two with `(n & (n - 1)) == 0`.

---

In `detect_set_conflicts`, map each `set_index` to a Python `set()` of tags so repeated accesses to the same `(set_index, tag)` only count once toward occupancy.
