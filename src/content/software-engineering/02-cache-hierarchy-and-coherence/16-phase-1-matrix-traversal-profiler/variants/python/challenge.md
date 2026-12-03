Implement `profile_matrix_traversal(matrix: dict, cache: dict) -> dict` in Python combining row-major addressing, N-way set-associative LRU simulation, and AMAT calculation:

- `matrix`: `{"rows": int, "cols": int, "element_bytes": int}` (`>= 1`, `rows * cols <= 100_000`, non-bool ints).
- `cache`: `{"cache_size_bytes": int, "line_size_bytes": int, "ways": int, "l1_hit_ns": float, "ram_latency_ns": float}` (power-of-two geometry with `cache_size_bytes >= line_size_bytes * ways`; finite non-negative latencies, non-bool).
- Uses `address(r, c) = (r * cols + c) * element_bytes` on separate fresh cold caches for `row_major` (`r` outer, `c` inner) and `col_major` (`c` outer, `r` inner).
- Returns `{"row_major": metrics, "col_major": metrics, "speedup_ratio": float}` where `metrics` has `"accesses"`, `"hits"`, `"misses"`, `"hit_rate"`, `"total_latency_ns"`, `"amat_ns"`, and `speedup_ratio = 1.0 if row_major["total_latency_ns"] == 0 else col_major["total_latency_ns"] / row_major["total_latency_ns"]`.
