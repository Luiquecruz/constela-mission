import math


def _require_pos_int(value: int, name: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value < 1:
        raise ValueError(f"{name} must be a positive integer")
    return value


def _require_power_of_two(value: int, name: str) -> int:
    v = _require_pos_int(value, name)
    if (v & (v - 1)) != 0:
        raise ValueError(f"{name} must be a power of two")
    return v


def _require_non_neg_finite(value: float, name: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or value < 0:
        raise ValueError(f"{name} must be a finite non-negative number")
    return float(value)


def _simulate_addresses(
    addresses: list[int],
    set_count: int,
    line_size_bytes: int,
    ways: int,
    l1_hit_ns: float,
    ram_latency_ns: float,
) -> dict:
    sets: dict[int, list[int]] = {}
    hits = 0
    misses = 0

    for addr in addresses:
        line_index = addr // line_size_bytes
        set_index = line_index % set_count
        tag = line_index // set_count
        bucket = sets.setdefault(set_index, [])
        if tag in bucket:
            hits += 1
            bucket.remove(tag)
            bucket.append(tag)
        else:
            misses += 1
            if len(bucket) == ways:
                bucket.pop(0)
            bucket.append(tag)

    accesses = len(addresses)
    total_latency_ns = accesses * l1_hit_ns + misses * ram_latency_ns
    return {
        "accesses": accesses,
        "hits": hits,
        "misses": misses,
        "hit_rate": hits / accesses,
        "total_latency_ns": total_latency_ns,
        "amat_ns": total_latency_ns / accesses,
    }


def profile_matrix_traversal(matrix: dict, cache: dict) -> dict:
    if not isinstance(matrix, dict) or not isinstance(cache, dict):
        raise ValueError("matrix and cache must be dicts")

    rows = _require_pos_int(matrix.get("rows"), "rows")
    cols = _require_pos_int(matrix.get("cols"), "cols")
    element_bytes = _require_pos_int(matrix.get("element_bytes"), "element_bytes")
    if rows * cols > 100_000:
        raise ValueError("matrix elements must not exceed 100,000")

    cache_size = _require_power_of_two(cache.get("cache_size_bytes"), "cache_size_bytes")
    line_size = _require_power_of_two(cache.get("line_size_bytes"), "line_size_bytes")
    ways = _require_power_of_two(cache.get("ways"), "ways")
    if cache_size < line_size * ways:
        raise ValueError("cache_size_bytes must be at least line_size_bytes * ways")
    l1_hit_ns = _require_non_neg_finite(cache.get("l1_hit_ns"), "l1_hit_ns")
    ram_latency_ns = _require_non_neg_finite(cache.get("ram_latency_ns"), "ram_latency_ns")

    set_count = cache_size // (line_size * ways)
    row_addresses = [(r * cols + c) * element_bytes for r in range(rows) for c in range(cols)]
    col_addresses = [(r * cols + c) * element_bytes for c in range(cols) for r in range(rows)]

    row_major = _simulate_addresses(row_addresses, set_count, line_size, ways, l1_hit_ns, ram_latency_ns)
    col_major = _simulate_addresses(col_addresses, set_count, line_size, ways, l1_hit_ns, ram_latency_ns)
    speedup_ratio = 1.0 if row_major["total_latency_ns"] == 0 else col_major["total_latency_ns"] / row_major["total_latency_ns"]

    return {
        "row_major": row_major,
        "col_major": col_major,
        "speedup_ratio": speedup_ratio,
    }
