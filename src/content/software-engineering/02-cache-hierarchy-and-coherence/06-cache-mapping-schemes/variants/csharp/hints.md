Check `(long)config.LineSizeBytes * config.Ways` so multiplying two integers cannot overflow `int` before comparing against `config.CacheSizeBytes`.

---

Compute `setCount`, `lineIndex`, `offset`, `setIndex`, and `tag` using `long` division and modulo before narrowing `offset` and `setIndex` to `int`.

---

Use a `Dictionary<int, HashSet<long>>` keyed by `SetIndex` in `DetectSetConflicts` so repeated accesses to the same tag count only once toward set occupancy.
