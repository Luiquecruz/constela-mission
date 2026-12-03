Use an iterative worklist (`collections.deque`) in `_decrement_and_cascade` so reclaiming a deep parent-child chain never triggers `RecursionError`.

---

Guard `size_bytes` with `isinstance(v, bool)` alongside integer bounds `1..100_000_000`.

---

Sort `detect_leaked_cycles()` lexicographically with `sorted(...)` for deterministic cross-runtime ordering.
