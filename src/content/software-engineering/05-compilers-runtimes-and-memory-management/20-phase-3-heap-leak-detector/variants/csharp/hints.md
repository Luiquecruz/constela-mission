Prune every snapshot strictly to reachable nodes starting from `Roots` before measuring tag shallow totals, heap slope, or dominator retained sizes.

---

Static caches stay absent from `SuspectTags` and `TopRetainers` because `NetGrowthBytes == 0` fails growth thresholds.

---

Sort `SuspectTags` and `TopRetainers` explicitly with `List<T>.Sort(...)` using `StringComparer.Ordinal` tie-breakers rather than LINQ.
