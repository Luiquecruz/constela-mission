When sifting down, inspect both `left = 2 * idx + 1` and `right = 2 * idx + 2` (guarded by `< _heap.Count`) and swap with the smaller of the two children.

---

Wrap each item privately with an increasing `long Seq` so equal priorities pop deterministically in FIFO order.

---

Use `Assert.SequenceEqual` when comparing `IReadOnlyList<QueueItem>` values in tests.
