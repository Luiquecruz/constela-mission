Check `isinstance(value, int) and not isinstance(value, bool)` so booleans are not accepted as integers.
---
For negative values in `to_twos_complement`, add `1 << bits` (in Python arbitrary-precision integers, `1 << 32` is exact) and format with `f"{unsigned:0{bits}b}"`.
---
In `wrapping_add_signed`, compute `wrapped = (a + b) & ((1 << bits) - 1)`, subtract `1 << bits` when `wrapped >= (1 << (bits - 1))`, and set `overflow = (a >= 0 and b >= 0 and result < 0) or (a < 0 and b < 0 and result >= 0)`.
---
In `audit_float_ledger`, accumulate `exact_cents += cents` and `naive += cents / 100.0` sequentially in a `for` loop rather than calling `sum(...)`, then check `abs(naive * 100.0 - exact_cents) > 1e-9`.
