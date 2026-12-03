Prune every snapshot down to nodes reachable from `roots` BEFORE computing `net_heap_growth_bytes`, `growth_ticks`, tag totals, or dominator retained sizes.

---

Static caches stay out of `suspect_tags` because `net_growth_bytes == 0` and `growth_ticks == 0` fail all positive slope gates.

---

Exclude `bool` explicitly on `tick`, `size_bytes`, `min_growth_ticks`, `min_net_growth_bytes`, and `min_retained_slope_bytes_per_tick`.
