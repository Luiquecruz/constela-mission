1. Validate `config` dictionary types, bounds (`0..100_000` items), power-of-two `line_size_bytes`, latencies, and `linked_node_addresses` elements.
2. Implement a shared helper iterating over an address sequence to count `line_transfers`, `coalesced_hits`, `total_latency_ns`, and `amat_ns`.
3. Compute both results plus `speedup_ratio` with a zero-latency guard.
