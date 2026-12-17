Implement `analyze_memory_traffic(snapshots: list[dict], config: dict) -> dict` in Python combining reachability pruning, dominator retained-size tracking, and growth-slope classification:

- **Validation**:
  - `snapshots`: list of length `>= 2` with strictly increasing non-negative int `tick` (`bool` excluded); each node has unique non-empty trimmed `id`, non-empty trimmed `tag`, int `0 <= size_bytes <= 100_000_000`, valid `roots`, and non-dangling `refs`.
  - `config`: int `min_growth_ticks >= 1`, int `min_net_growth_bytes >= 1`, finite float `min_retained_slope_bytes_per_tick > 0`.
- **Output**: `{"leak_detected", "net_heap_growth_bytes", "heap_slope_bytes_per_tick", "consecutive_growth_ticks", "suspect_tags", "top_retainers"}`:
  - Ignore unreachable nodes in every snapshot before accumulating reachable totals, tag sums, or dominator retained sizes.
  - `suspect_tags`: reachable tags satisfying `net_growth_bytes >= min_net_growth_bytes`, `growth_ticks >= min_growth_ticks`, and `slope_bytes_per_tick >= min_retained_slope_bytes_per_tick`, sorted by `(-slope_bytes_per_tick, tag)`.
  - `top_retainers`: final-snapshot reachable nodes with `retained_growth_bytes = final_retained_bytes - initial_retained_bytes > 0` (treating absent initial nodes as `0`), sorted by `(-retained_growth_bytes, id)`.
