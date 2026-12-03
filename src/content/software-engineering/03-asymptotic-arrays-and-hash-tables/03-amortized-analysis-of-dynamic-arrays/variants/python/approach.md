1. Write shared validators checking integer bounds (`0..1_000_000` for counts, `1..1_000_000` for capacity) while rejecting `bool`, `nan`, and `inf`.
2. Track `size`, `capacity`, `total_writes`, `resize_count`, and `max_single_append_cost` across the `append_count` loop.
3. Return snake_case dictionary keys from both `simulate_amortized_appends` and `accounting_balance`.
