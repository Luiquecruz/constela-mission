Implement `simulate_syscall_workload(config: dict, requests: list[dict]) -> dict` in Python to compare unbuffered per-request syscalls against user-space batching:

- **Validation** (reject `bool` on numbers):
  - `config`: finite `mode_switch_ns > 0`, `context_switch_ns > 0`, `cache_refill_penalty_ns >= 0`, `per_byte_copy_ns >= 0`, int `1 <= batch_buffer_bytes <= 10_000_000`, int `1 <= max_pending_ops <= 100_000`.
  - `requests`: list of `{"bytes": int (1..10_000_000), "forces_context_switch": bool}`.
- **Rules**:
  - **Unbuffered**: every request pays `2 * mode_switch_ns + bytes * per_byte_copy_ns` (`+ context_switch_ns + cache_refill_penalty_ns` and `context_switches += 1` when `forces_context_switch`).
  - **Batched**: blocking requests flush any pending buffer first, then run individually; non-blocking requests flush first if `buffered_bytes > 0 and (buffered_bytes + bytes > batch_buffer_bytes or buffered_ops >= max_pending_ops)`, accumulate, and flush when hitting capacity; flush any trailing buffer at EOF.
- **Returns**: `{"total_bytes", "unbuffered", "batched", "syscall_reduction_ratio", "latency_speedup_ratio"}` (`0` totals and `1.0` ratios when `requests` is empty).
