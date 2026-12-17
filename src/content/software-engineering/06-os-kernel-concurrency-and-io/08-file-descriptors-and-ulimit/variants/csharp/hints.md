Keep `_fdToOfd` (`Dictionary<int, int>`) separate from `_ofds` (`Dictionary<int, OfdEntry>`) so duplicated FDs cleanly share one mutable reference count.

---

Scan `for (int fd = 0; fd < _softLimit; fd++)` to find the lowest free FD. Check availability **before** incrementing `ofd.RefCount` inside `Dup` so `EMFILE` never mutates reference counts.

---

Make sure `LowestFreeFd` in `FdTableStats` is `int?` so C# callers distinguish slot `0` (free stdin after `Close(0)`) from `null` (all slots `< SoftLimit` occupied).
