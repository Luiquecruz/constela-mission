1. Validate `config` dictionary fields and power-of-two `line_size_bytes` while rejecting `bool`.
2. Build a shared `_simulate_layout(record_count, hot_bytes, stride, ...)` helper computing line transitions, bytes transferred, utilization, and AMAT.
3. Return `aos`, `soa`, `line_reduction_ratio`, and `latency_speedup_ratio` with zero-safe denominators.
