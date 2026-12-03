During a resize when `size == capacity`, all `size` existing elements are copied before writing the incoming element (`stepCost = size + 1`).

---

Use `Math.Max(capacity + 1, (int)Math.Floor(capacity * growthFactor))` to compute the new capacity safely across fractional multipliers.

---

Accumulate `TotalWrites` in a `long` so large sequences cannot overflow `int`.
