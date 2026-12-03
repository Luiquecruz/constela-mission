Initialize `var states = Enumerable.Repeat("I", coreCount).ToArray();`. Keep local hits and `E -> M` silent without incrementing `busTransactions`.

---

On `"write"` from `"S"` or `"I"`, loop across every peer core `o != step.Core` whose state is not `"I"`, incrementing `invalidations` for each peer cleared to `"I"` and `writebacks` if a peer held `"M"`.

---

Validate `ArgumentOutOfRangeException` for `coreCount < 1` or out-of-bounds `Core`, and `ArgumentException` for unknown `Op`.
