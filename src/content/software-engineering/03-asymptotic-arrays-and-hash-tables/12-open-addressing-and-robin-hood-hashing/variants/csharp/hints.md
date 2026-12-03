Replace deleted entries with a `TOMBSTONE` marker instead of removing them cleanly to `EMPTY` so keys further down the probe run remain reachable.

---

Use `Dictionary<int, Slot>` for sparse storage so large capacities consume zero upfront bucket memory for unused indices.

---

In Robin Hood lookups, break early as soon as `slot.Psl < dist`.
