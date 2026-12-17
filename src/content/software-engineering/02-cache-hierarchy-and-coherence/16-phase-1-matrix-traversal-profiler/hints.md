Remember that both traversals share the same row-major physical memory layout: element `(r, c)` always lives at byte address `(r * cols + c) * elementBytes`. Only the loop nesting (`r` outer vs `c` outer) changes.

---

Simulate a fresh cold cache for `rowMajor` and a second fresh cold cache for `colMajor`. Each cache tracks a `Map<number, number[]>` (or array of `setCount` LRU lists) mapping `setIndex` to its resident tags ordered oldest-to-newest.

---

Compute `totalLatencyNs = accesses * l1HitNs + misses * ramLatencyNs` (every access pays `l1HitNs` for the L1 lookup, and misses additionally pay `ramLatencyNs`), then divide by `accesses` for `amatNs`.
