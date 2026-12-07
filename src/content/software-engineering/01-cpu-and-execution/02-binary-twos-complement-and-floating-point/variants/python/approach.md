1. Write a shared validator for `bits` (`isinstance(bits, int) and not isinstance(bits, bool) and 2 <= bits <= 32`) that returns the signed bounds `[-(1 << (bits - 1)), (1 << (bits - 1)) - 1]`.
2. In `to_twos_complement`, validate `value` against the signed bounds, add `1 << bits` when `value < 0`, and format as a zero-padded `bits`-character binary string.
3. In `from_twos_complement`, verify `bit_string` is a `str` of length `2..32` containing only `'0'` and `'1'`, parse `int(bit_string, 2)`, and subtract `1 << len(bit_string)` when the leading character is `'1'`.
4. In `wrapping_add_signed`, mask `(a + b)` with `(1 << bits) - 1`, convert values `>= 1 << (bits - 1)` to negative signed values, and return `{"result": ..., "overflow": ...}`.
5. In `audit_float_ledger`, accumulate integer `exact_cents` and sequential float `naive += cents / 100.0` in a loop and compare `abs(naive * 100.0 - exact_cents)` against `1e-9`.
