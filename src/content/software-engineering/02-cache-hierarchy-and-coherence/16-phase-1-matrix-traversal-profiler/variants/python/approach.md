1. Validate `matrix` (`rows`, `cols`, `element_bytes`, max `100,000` elements) and `cache` (power-of-two geometry, finite non-negative latencies).
2. Implement a cold N-way LRU cache simulator helper decoding `line_index = addr // line_size_bytes`, `set_index = line_index % set_count`, and `tag = line_index // set_count`.
3. Build row-major (`r` outer, `c` inner) and column-major (`c` outer, `r` inner) address lists using `(r * cols + c) * element_bytes`.
4. Return `row_major`, `col_major`, and `speedup_ratio`.
