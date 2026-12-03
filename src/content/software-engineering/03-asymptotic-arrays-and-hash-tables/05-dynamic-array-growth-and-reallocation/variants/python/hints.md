Use `max(capacity + 1, math.floor(capacity * factor))` on overflow so fractional multipliers at `capacity = 1` advance smoothly to `2`.

---

Avoid mutable default arguments in Python by setting `policies: list[float] | None = None` and expanding `None` to `[1.5, 2.0]`, while still raising `ValueError` when the caller explicitly passes `[]`.

---

Guard integers and floats against `bool` via `isinstance(value, bool)` before running range checks.
