Implement `GenerationalGc` in Python simulating Gen 0, Gen 1, Gen 2 lifetimes, write-barrier remembered sets, and minor vs. major collections:

- **`__init__(self, config: dict)`**: validate integer `1 <= eden_capacity_bytes <= 100_000_000` and `1 <= promotion_age <= 10` (reject `bool`).
- **`allocate(self, obj_id: str, size_bytes: int) -> None`**: validate non-empty unique `obj_id` and integer `1 <= size_bytes <= eden_capacity_bytes`. Starts in Gen 0 with `age = 0`.
- **`add_root` / `remove_root`**, **`add_reference` / `remove_reference`**: maintain roots and edges; write barrier adds `(from_id, to_id)` to remembered set when `from.gen == 2 and to.gen < 2`.
- **`minor_collect(self) -> dict`**: increment `minor_collections`, trace young (`gen < 2`) reachable from young `roots` plus live remembered edges (`remembered_roots_scanned`), sweep unmarked young objects (keep Gen 2 untouched), increment survivor age, promote `age >= promotion_age` to `gen = 2` (else `gen = 1`), rebuild remembered set, and return `{"reclaimed_count", "reclaimed_bytes", "promoted_count", "promoted_ids", "remembered_roots_scanned"}`.
- **`major_collect(self) -> dict`**: full mark-and-sweep from all `roots` across all generations; return `{"reclaimed_count", "reclaimed_bytes", "live_count", "live_bytes"}`.
- **`stats(self) -> dict`**: return `{"gen0_count", "gen1_count", "gen2_count", "remembered_set_size", "minor_collections", "major_collections", "total_promotions"}`.
