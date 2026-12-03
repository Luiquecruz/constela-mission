Maintain a `Set<string>` of already-inserted keys so duplicate keys update cleanly without bumping `size` or triggering unnecessary rehashes.

---

Use a `while ((size + 1) / capacity > maxLoadFactor)` loop (rather than a single `if`) so even tiny initial capacities like `1` with low `maxLoadFactor` grow until the next insertion satisfies the threshold.

---

Wait to increment `size` until *after* any triggered rehash finishes so `totalRehashedEntries` counts only the `size` keys already present in the table.
