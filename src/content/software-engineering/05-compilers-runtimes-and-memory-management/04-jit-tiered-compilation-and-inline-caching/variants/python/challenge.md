Implement `simulate_jit_and_ic(config: dict, events: list[dict]) -> dict` in Python to model tiered JIT warm-up, speculative deoptimization, and inline cache degradation:

- **Validation** (reject `bool` on numbers):
  - `baseline_threshold` int `>= 1`; `optimize_threshold` int `> baseline_threshold`; `max_polymorphic_shapes` int `1..8`.
  - `interpreter_cost_ns`, `baseline_cost_ns`, `optimized_cost_ns` finite floats/ints `> 0`; `ic_hit_penalty_ns`, `poly_penalty_ns`, `mega_penalty_ns`, `deopt_penalty_ns` finite `>= 0`.
  - Each event dict has non-empty stripped `shape: str` and `is_numeric_type: bool`.
- **Per-Event Rules**:
  1. **Inline Cache (`ic_state`)**: starts `"uninitialized"`.
     - If already `"megamorphic"`, add `shape` to unique set and pay `mega_penalty_ns`.
     - Else if `shape` is already cached, pay `ic_hit_penalty_ns` (`"monomorphic"`) or `poly_penalty_ns` (`"polymorphic"`).
     - Else pay `mega_penalty_ns` (miss), cache `shape`, and transition: `1` unique -> `"monomorphic"`, `2..max_polymorphic_shapes` -> `"polymorphic"`, `> max_polymorphic_shapes` -> `"megamorphic"`.
  2. **Execution Tier & Deoptimization**: starts `"interpreter"`, `hotness = 0`, `speculated_numeric = None`.
     - If `tier == "optimized"` and `event["is_numeric_type"] != speculated_numeric`: `deopt_count += 1`, drop `tier = "interpreter"`, reset `hotness = 0`, set `speculated_numeric = None`, pay `deopt_penalty_ns + interpreter_cost_ns`.
     - Otherwise pay current tier cost, `hotness += 1`, promote `"interpreter" -> "baseline"` at `hotness >= baseline_threshold` (`baseline_compiles += 1`), and `"baseline" -> "optimized"` at `hotness >= optimize_threshold` (`optimized_compiles += 1`, lock `speculated_numeric = event["is_numeric_type"]`).
- Return `{"final_tier", "ic_state", "unique_shape_count", "total_calls", "baseline_compiles", "optimized_compiles", "deopt_count", "total_cost_ns"}`.
