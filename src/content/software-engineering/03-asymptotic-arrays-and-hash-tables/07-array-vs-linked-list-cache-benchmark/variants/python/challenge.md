Implement `compare_traversal_locality(config: dict)` in Python to compare cache-line streaming transfers and AMAT between a contiguous array and a scattered linked list:

- `config` has keys `"item_count"`, `"array_element_bytes"`, `"linked_node_addresses"`, `"line_size_bytes"`, `"l1_hit_ns"`, and `"ram_latency_ns"`.
- Contiguous array trace generates `item_count` sequential byte addresses `[i * array_element_bytes for i in range(item_count)]`.
- Linked list trace uses `linked_node_addresses`.
- In the single-line streaming model:
  - Whenever `addr // line_size_bytes` differs from `prev_line` (or on the first access), increment `line_transfers`; otherwise increment `coalesced_hits`.
  - `total_latency_ns = accesses * l1_hit_ns + line_transfers * ram_latency_ns`
  - `amat_ns = 0.0 if accesses == 0 else total_latency_ns / accesses`
- Returns `{"array_result": ..., "linked_list_result": ..., "speedup_ratio": ...}`, with `speedup_ratio = 1.0` if `array_result["total_latency_ns"] == 0` else `linked_list_result["total_latency_ns"] / array_result["total_latency_ns"]`.
- Rejects `bool` scalars, `item_count` outside `0..100_000`, mismatched `linked_node_addresses`, negative addresses, non-power-of-two `line_size_bytes`, or invalid latencies.
