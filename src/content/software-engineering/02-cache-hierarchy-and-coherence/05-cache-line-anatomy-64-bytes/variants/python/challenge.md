Implement three helpers modeling cache-line alignment and transfer coalescing in Python:

1. `cache_line_index(byte_address: int, line_size_bytes: int = 64) -> int`
   - Returns the zero-based aligned cache line index (`byte_address // line_size_bytes`).
   - Rejects booleans or non-integers, negative `byte_address`, and `line_size_bytes` that is not a positive power of two (`ValueError`).

2. `count_line_transfers(addresses: list[int], line_size_bytes: int = 64) -> dict[str, int]`
   - Simulates a one-line streaming cache buffer over `addresses` in order:
     - For an empty list, returns `{"total_accesses": 0, "line_transfers": 0, "coalesced_hits": 0}`.
     - Increments `line_transfers` whenever the line index differs from the previous access (or is the first access); otherwise increments `coalesced_hits`.
   - Rejects invalid addresses or invalid `line_size_bytes` with `ValueError`.

3. `measure_span_lines(start_address: int, byte_length: int, line_size_bytes: int = 64) -> int`
   - Returns how many distinct aligned cache lines `[start_address, start_address + byte_length)` touches (`0` when `byte_length == 0`, else `cache_line_index(start_address + byte_length - 1, line_size_bytes) - cache_line_index(start_address, line_size_bytes) + 1`).
   - Rejects negative `byte_length`, booleans/non-integers, or invalid `line_size_bytes` with `ValueError`.
