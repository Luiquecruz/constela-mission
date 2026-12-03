Always grow capacity via `Math.max(capacity + 1, Math.floor(capacity * factor))` so fractional multipliers at `capacity = 1` advance to at least `2` rather than looping forever.

---

A resize only triggers when an append arrives and `size === capacity`. If `targetSize <= initialCapacity`, `resizeCount` and `totalCopiedElements` both stay `0`.

---

Remember that `wastedSlots = finalCapacity - targetSize` only depends on the capacity remaining unused at the end of all `targetSize` appends.
