During a resize when `size == capacity`, all `size` existing elements are copied into the new buffer in addition to writing the incoming element (`step_cost = size + 1`).

---

Use `max(capacity + 1, math.floor(capacity * growth_factor))` for the new capacity so small buffers with fractional factors still increase by at least one slot.

---

Guard numeric inputs with `isinstance(value, bool)` in Python because `bool` subclasses `int`.
