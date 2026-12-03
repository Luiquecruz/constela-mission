Implement two functions modeling hash-table load factor thresholds, rehashing overhead, and Knuth probe estimates in Python:

1. `simulate_rehashing(keys: list[str], config: dict) -> dict`
   - `config` has `"initial_capacity"`, `"max_load_factor"`, and optional `"growth_factor"` (default `2.0`).
   - Validates `1 <= initial_capacity <= 100_000`, `0 < max_load_factor <= 1.0`, finite `growth_factor > 1.0` (rejecting `bool`), and list of `str` `keys`.
   - Tracks seen unique keys; duplicate updates do not grow `size` or trigger rehashes.
   - Returns `{"unique_keys", "final_capacity", "final_load_factor", "rehash_count", "total_rehashed_entries", "max_single_rehash_entries"}`.

2. `estimate_expected_probes(load_factor: float) -> dict[str, float]`
   - Validates finite `0 <= load_factor < 1` (rejecting `bool`).
   - Returns `{"chaining_avg", "linear_probing_hit_avg", "linear_probing_miss_avg"}`.
