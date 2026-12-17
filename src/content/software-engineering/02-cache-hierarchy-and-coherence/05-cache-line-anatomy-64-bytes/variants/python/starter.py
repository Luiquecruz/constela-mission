def cache_line_index(byte_address: int, line_size_bytes: int = 64) -> int:
    # TODO: validate inputs and return byte_address // line_size_bytes
    return 0


def count_line_transfers(addresses: list[int], line_size_bytes: int = 64) -> dict[str, int]:
    # TODO: validate inputs and simulate 1-line coalescing buffer
    return {"total_accesses": 0, "line_transfers": 0, "coalesced_hits": 0}


def measure_span_lines(start_address: int, byte_length: int, line_size_bytes: int = 64) -> int:
    # TODO: return how many aligned cache lines [start_address, start_address + byte_length) spans
    return 0
