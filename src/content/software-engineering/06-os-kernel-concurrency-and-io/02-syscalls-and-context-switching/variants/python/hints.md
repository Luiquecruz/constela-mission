Check `buffered_bytes > 0` before flushing on blocking requests, pre-overflow boundaries, or end-of-stream so empty batches never trigger syscalls.

---

Return `syscall_reduction_ratio = 1.0` and `latency_speedup_ratio = 1.0` when `requests` is empty instead of dividing by zero.

---

Guard numeric inputs against `bool` via `isinstance(v, bool)`.
