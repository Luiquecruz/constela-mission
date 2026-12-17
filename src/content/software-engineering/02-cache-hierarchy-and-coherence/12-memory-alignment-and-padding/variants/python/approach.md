1. Validate `line_size_bytes`, non-empty `fields`, unique trimmed names, positive integer sizes, power-of-two alignments, and boolean `isolate_line`.
2. Advance `cursor` up to `effective_align`, recording `offset` and `cache_line = offset // line_size_bytes`.
3. Update `struct_align` with `effective_align` and accumulate `payload_bytes`.
4. Round the final `cursor` up to `struct_align` for `total_size`, then compute `padding_bytes = total_size - payload_bytes`.
