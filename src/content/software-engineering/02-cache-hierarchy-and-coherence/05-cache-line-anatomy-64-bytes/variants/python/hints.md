Remember that `byte_length == 0` touches zero cache lines, while non-empty spans cover bytes from `start_address` through `start_address + byte_length - 1` inclusive.

---

In Python, `isinstance(True, int)` is `True`! Always reject booleans explicitly (`isinstance(v, bool) or not isinstance(v, int)`), and check power-of-two with `line_size_bytes >= 1 and (line_size_bytes & (line_size_bytes - 1)) == 0`.

---

In `count_line_transfers`, track `prev_line: int | None = None`, iterate through `addresses`, and increment `line_transfers` whenever `line != prev_line` (otherwise increment `coalesced_hits`).
