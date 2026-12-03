In `might_contain(key)`, return `False` on the very first zero bit encountered; never return `True` after checking only one bit.

---

Mask 32-bit FNV-1a and `fmix32` intermediate operations with `& 0xFFFFFFFF` and force `h2 |= 1` before computing `(h1 + i * h2) % bit_count`.

---

Use `math.floor(val + 0.5)` for half-up rounding in `optimal_bloom_params` (instead of Python's default round-half-to-even `round()`), and guard `bool` arguments.
