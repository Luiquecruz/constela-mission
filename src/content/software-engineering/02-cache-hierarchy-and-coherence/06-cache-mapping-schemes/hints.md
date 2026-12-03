Use `Math.floor(address / lineSizeBytes)` and `%` rather than 32-bit bitwise shifts (`>>`, `&`) so large safe integers above `2^32` decode accurately.

---

For `detectSetConflicts`, keep a `Map<number, Set<number>>` keyed by `setIndex` storing the unique `tag` values observed in that set—repeated accesses to an already-seen `(setIndex, tag)` must not inflate occupancy.

---

After scanning all addresses, compute `maxOccupancy` across the map values and filter set keys whose `tags.size > config.ways`, sorting numerically (`(a, b) => a - b`).
