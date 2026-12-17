1. Write validation helpers that reject booleans, non-integers, negative addresses, and non-power-of-two line sizes with `ValueError`.
2. Implement `cache_line_index` using floor division (`byte_address // line_size_bytes`).
3. In `measure_span_lines`, return `0` when `byte_length == 0`, otherwise subtract the first byte's line index from the last byte's (`start_address + byte_length - 1`) line index and add `1`.
4. In `count_line_transfers`, scan `addresses` with a `prev_line` cursor and count each transition onto a different line as a transfer and each repeated line as a coalesced hit.
