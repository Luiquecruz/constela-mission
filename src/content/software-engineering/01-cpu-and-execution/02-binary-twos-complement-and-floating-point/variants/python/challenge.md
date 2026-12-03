Implement fixed-width two's complement conversion, wrapping signed addition, and floating-point drift detection for a ledger audit.

```python
def to_twos_complement(value: int, bits: int) -> str: ...
def from_twos_complement(bit_string: str) -> int: ...
def wrapping_add_signed(a: int, b: int, bits: int) -> dict[str, int | bool]: ...
def audit_float_ledger(cents_list: list[int]) -> dict[str, int | bool]: ...
```

Rules for every function:

- **Bit width bounds:** `bits` must be an integer (not a `bool`) between `2` and `32` inclusive; raise `ValueError` otherwise.
- **`to_twos_complement(value, bits)`:** `value` must be an integer in the signed range `[-2^(bits - 1), 2^(bits - 1) - 1]`; raise `ValueError` if out of range. Return the exact `bits`-character string of `'0'` and `'1'`.
- **`from_twos_complement(bit_string)`:** `bit_string` must be a `str` with length between `2` and `32` containing only `'0'` and `'1'`; raise `ValueError` otherwise. Decode it as a signed two's complement integer.
- **`wrapping_add_signed(a, b, bits)`:** `a` and `b` must be integers within the signed `bits` range; raise `ValueError` otherwise. Add `a + b` modulo `2^bits`, decode the wrapped `bits`-bit signed `result`, and return `{"result": result, "overflow": overflow}` where `overflow` is `True` when two non-negative operands wrap negative or two negative operands wrap non-negative.
- **`audit_float_ledger(cents_list)`:** validate that every entry is a strict `int` (not `bool` or `float`; raise `ValueError` otherwise), compute `exact_cents` by summing integer cents (Python integers do not overflow), and accumulate a sequential floating-point dollar sum `naive += cents / 100.0` in a loop (avoid `sum(...)`, which uses compensated summation in modern runtimes). Return `{"exact_cents": exact_cents, "has_drift": abs(naive * 100.0 - exact_cents) > 1e-9}`.
