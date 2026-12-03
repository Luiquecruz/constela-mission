During a resize when `size === capacity`, remember that all `size` existing elements must be copied into the new buffer in addition to writing the new element (`stepCost = size + 1`).

---

Use `Math.max(capacity + 1, Math.floor(capacity * growthFactor))` when computing the next capacity so small capacities like `1` with fractional factors (`1.5`) still advance by at least one slot.

---

In `accountingBalance`, initialize `balance = 0` and `minBalance = 0` before the loop, then check `balance < minBalance` after subtracting each step's real write cost from `balance + creditPerAppend`.
