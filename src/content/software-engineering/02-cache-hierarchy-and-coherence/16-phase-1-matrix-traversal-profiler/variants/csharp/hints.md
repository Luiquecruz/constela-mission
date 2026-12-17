Use `long` for `(long)r * matrix.Cols + c` multiplied by `matrix.ElementBytes` and `(long)cache.LineSizeBytes * cache.Ways` so intermediate products cannot overflow `int`.

---

Run two separate cold cache simulations (`List<long>[]` of length `setCount` for per-set LRU tag lists) over the row-major and column-major address lists.

---

Return `SpeedupRatio = rowMajor.TotalLatencyNs == 0.0 ? 1.0 : colMajor.TotalLatencyNs / rowMajor.TotalLatencyNs`.
