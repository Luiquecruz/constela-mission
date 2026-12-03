Implement two functions comparing dynamic array growth policies and preallocation in Python:

1. `compare_growth_policies(target_size: int, initial_capacity: int = 1, policies: list[float] | None = None) -> list[dict[str, int | float]]`
   - Defaults `policies` to `[1.5, 2.0]` when `None`.
   - For each finite `growth_factor > 1`, simulates appending `target_size` items starting at `size = 0` and `capacity = initial_capacity`.
   - On overflow (`size == capacity`), grows `capacity = max(capacity + 1, math.floor(capacity * growth_factor))`, increments `resize_count`, and adds `size` to `total_copied_elements`.
   - Returns `{"growth_factor", "final_capacity", "total_copied_elements", "resize_count", "wasted_slots", "wasted_ratio"}` per policy.
   - Rejects `bool` inputs, invalid bounds (`0..1_000_000` for `target_size`, `1..1_000_000` for capacities), empty/non-list `policies`, or factors `<= 1`.

2. `plan_preallocated_growth(target_size: int, preallocated_capacity: int, growth_factor: float = 2.0) -> dict[str, int]`
   - Simulates growth starting at `preallocated_capacity` and returns `{"resize_count", "total_copied_elements", "final_capacity"}`.
