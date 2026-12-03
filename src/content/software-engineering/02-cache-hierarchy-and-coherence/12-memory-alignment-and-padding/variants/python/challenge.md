Implement `layout_struct(fields: list[dict], line_size_bytes: int = 64) -> dict` in Python:

- Each item in `fields` is a dict with `"name"` (non-empty unique `str`), `"size"` (positive `int`), `"align"` (positive power-of-two `int`), and optional `"isolate_line"` (`bool`, defaults to `False`).
- Rejects booleans where integers are expected, invalid `line_size_bytes` (must be positive power of two), empty `fields`, or duplicate names with `ValueError`.
- Computes `effective_align = max(align, line_size_bytes) if isolate_line else align`, rounds `cursor` up to `effective_align` for `offset`, `cache_line = offset // line_size_bytes`, rounds final `cursor` up to `struct_align = max(effective_align)`, and returns:
  `{"total_size": int, "struct_align": int, "padding_bytes": int, "fields": [{"name": str, "offset": int, "size": int, "cache_line": int}, ...]}`.
