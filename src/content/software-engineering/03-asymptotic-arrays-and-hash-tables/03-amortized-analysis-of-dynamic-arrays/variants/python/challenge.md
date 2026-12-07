Implement two functions modeling dynamic array amortized write costs and the accounting method in Python:

1. `simulate_amortized_appends(append_count: int, initial_capacity: int = 1, growth_factor: float = 2.0) -> dict[str, int | float]`
   - Simulates appending `append_count` items starting from `size = 0` and `capacity = initial_capacity`.
   - On each append:
     - When `size == capacity`, grow `capacity = max(capacity + 1, math.floor(capacity * growth_factor))`, increment `resize_count`, and charge `step_cost = size + 1` writes (`size` copied elements plus `1` new write).
     - Otherwise, charge `step_cost = 1` write.
     - Increment `size`, add `step_cost` to `total_writes`, and update `max_single_append_cost`.
   - Returns `{"final_size", "final_capacity", "total_writes", "resize_count", "max_single_append_cost", "amortized_cost"}`.
   - Rejects `bool` values, negative/oversized counts (`> 1_000_000`), invalid `initial_capacity` (`< 1` or `> 1_000_000`), or non-finite `growth_factor <= 1`.

2. `accounting_balance(append_count: int, credit_per_append: float, initial_capacity: int = 1) -> dict[str, float | bool]`
   - Simulates capacity doubling (`growth_factor = 2`) starting with `balance = 0.0` and `min_balance = 0.0`.
   - On each append, updates `balance += credit_per_append - step_cost` and tracks `min_balance`.
   - Returns `{"min_balance", "final_balance", "is_sufficient"}` where `is_sufficient` is `min_balance >= 0`.
   - Rejects `bool` values, invalid counts/capacities, or non-finite / negative `credit_per_append`.
