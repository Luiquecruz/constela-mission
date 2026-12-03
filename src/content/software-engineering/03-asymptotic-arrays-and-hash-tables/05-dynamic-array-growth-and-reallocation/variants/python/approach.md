1. Build a shared simulation helper validating `target_size`, `initial_capacity`, and finite `growth_factor > 1`.
2. Track `size`, `capacity`, `resize_count`, and `total_copied_elements`, clamping resized capacities with `max(capacity + 1, ...)`.
3. Call the helper across every factor in `policies` for `compare_growth_policies` and once for `plan_preallocated_growth`.
