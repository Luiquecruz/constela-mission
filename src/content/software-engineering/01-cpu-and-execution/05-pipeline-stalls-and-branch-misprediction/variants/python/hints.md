Validate `mode`, `isinstance(penalty_cycles, int) and not isinstance(penalty_cycles, bool) and penalty_cycles >= 0`, and `all(isinstance(item, bool) for item in outcomes)` before iterating.
---
Keep `state = 1` for `"two-bit"` before the loop, compute `predicted = state >= 2`, increment `mispredictions` when `predicted != actual`, and then update `state = min(3, state + 1) if actual else max(0, state - 1)`.
---
Handle `len(outcomes) == 0` explicitly so `accuracy` returns `1.0` instead of raising `ZeroDivisionError`.
