def _validate_int(value: int, name: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value < 0:
        raise ValueError(f"{name} must be a non-negative integer")
    return value


def _validate_line_size(line_size_bytes: int) -> int:
    if isinstance(line_size_bytes, bool) or not isinstance(line_size_bytes, int) or line_size_bytes < 1:
        raise ValueError("line_size_bytes must be a positive integer")
    if (line_size_bytes & (line_size_bytes - 1)) != 0:
        raise ValueError("line_size_bytes must be a power of two")
    return line_size_bytes


def cache_line_index(byte_address: int, line_size_bytes: int = 64) -> int:
    addr = _validate_int(byte_address, "byte_address")
    line_size = _validate_line_size(line_size_bytes)
    return addr // line_size


def count_line_transfers(addresses: list[int], line_size_bytes: int = 64) -> dict[str, int]:
    line_size = _validate_line_size(line_size_bytes)
    if not isinstance(addresses, list):
        raise ValueError("addresses must be a list")

    line_transfers = 0
    coalesced_hits = 0
    prev_line: int | None = None

    for raw_addr in addresses:
        line = cache_line_index(raw_addr, line_size)
        if prev_line is None or line != prev_line:
            line_transfers += 1
            prev_line = line
        else:
            coalesced_hits += 1

    return {
        "total_accesses": len(addresses),
        "line_transfers": line_transfers,
        "coalesced_hits": coalesced_hits,
    }


def measure_span_lines(start_address: int, byte_length: int, line_size_bytes: int = 64) -> int:
    start = _validate_int(start_address, "start_address")
    length = _validate_int(byte_length, "byte_length")
    line_size = _validate_line_size(line_size_bytes)
    if length == 0:
        return 0
    first_line = cache_line_index(start, line_size)
    last_line = cache_line_index(start + length - 1, line_size)
    return last_line - first_line + 1
