def _is_power_of_two(value: int) -> bool:
    return not isinstance(value, bool) and isinstance(value, int) and value >= 1 and (value & (value - 1)) == 0


def _align_up(value: int, alignment: int) -> int:
    return ((value + alignment - 1) // alignment) * alignment


def layout_struct(fields: list[dict], line_size_bytes: int = 64) -> dict:
    if not _is_power_of_two(line_size_bytes):
        raise ValueError("line_size_bytes must be a positive power of two")
    if not isinstance(fields, list) or len(fields) == 0:
        raise ValueError("fields must be a non-empty list")

    seen_names: set[str] = set()
    placed: list[dict] = []
    cursor = 0
    struct_align = 1
    payload_bytes = 0

    for field in fields:
        if not isinstance(field, dict):
            raise ValueError("each field must be a dict")
        raw_name = field.get("name")
        if not isinstance(raw_name, str) or len(raw_name.strip()) == 0:
            raise ValueError("field name must be a non-empty string")
        name = raw_name.strip()
        if name in seen_names:
            raise ValueError(f"duplicate field name: {name}")
        seen_names.add(name)

        size = field.get("size")
        if isinstance(size, bool) or not isinstance(size, int) or size < 1:
            raise ValueError("field size must be a positive integer")
        align = field.get("align")
        if not _is_power_of_two(align):
            raise ValueError("field align must be a positive power of two")
        isolate = field.get("isolate_line", False)
        if not isinstance(isolate, bool):
            raise ValueError("isolate_line must be a boolean")

        effective_align = max(align, line_size_bytes) if isolate else align
        offset = _align_up(cursor, effective_align)
        cache_line = offset // line_size_bytes
        placed.append({
            "name": name,
            "offset": offset,
            "size": size,
            "cache_line": cache_line,
        })
        cursor = offset + size
        struct_align = max(struct_align, effective_align)
        payload_bytes += size

    total_size = _align_up(cursor, struct_align)
    padding_bytes = total_size - payload_bytes
    return {
        "total_size": total_size,
        "struct_align": struct_align,
        "padding_bytes": padding_bytes,
        "fields": placed,
    }
