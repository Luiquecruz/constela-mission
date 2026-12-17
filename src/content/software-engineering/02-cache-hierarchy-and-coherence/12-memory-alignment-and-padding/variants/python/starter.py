def layout_struct(fields: list[dict], line_size_bytes: int = 64) -> dict:
    # TODO: validate inputs and compute offsets, cache_line, struct_align, total_size, and padding_bytes
    return {"total_size": 0, "struct_align": 1, "padding_bytes": 0, "fields": []}
