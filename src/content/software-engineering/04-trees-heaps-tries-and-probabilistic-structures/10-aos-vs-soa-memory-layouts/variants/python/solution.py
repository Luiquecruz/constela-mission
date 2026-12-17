import math

_MAX_RECORDS = 100_000


def _validate_int(value: int, name: str, min_val: int, max_val: int | None = None) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value < min_val:
        raise ValueError(f"{name} must be an integer >= {min_val}")
    if max_val is not None and value > max_val:
        raise ValueError(f"{name} must be <= {max_val}")
    return value


def _validate_float(value: float, name: str, min_exclusive: bool) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f"{name} must be a finite number")
    num = float(value)
    if (min_exclusive and num <= 0.0) or (not min_exclusive and num < 0.0):
        raise ValueError(f"{name} out of range")
    return num


def _simulate_layout(
    record_count: int,
    hot_field_bytes: int,
    stride: int,
    line_size_bytes: int,
    l1_hit_ns: float,
    ram_latency_ns: float,
) -> dict[str, int | float]:
    line_transfers = 0
    coalesced_hits = 0
    prev_line: int | None = None

    for i in range(record_count):
        line = (i * stride) // line_size_bytes
        if prev_line is None or line != prev_line:
            line_transfers += 1
            prev_line = line
        else:
            coalesced_hits += 1

    bytes_transferred = line_transfers * line_size_bytes
    useful_bytes = record_count * hot_field_bytes
    cache_utilization = 0.0 if bytes_transferred == 0 else useful_bytes / bytes_transferred
    total_latency_ns = record_count * l1_hit_ns + line_transfers * ram_latency_ns
    amat_ns = 0.0 if record_count == 0 else total_latency_ns / record_count

    return {
        "accesses": record_count,
        "line_transfers": line_transfers,
        "coalesced_hits": coalesced_hits,
        "bytes_transferred": bytes_transferred,
        "useful_bytes": useful_bytes,
        "cache_utilization": cache_utilization,
        "total_latency_ns": total_latency_ns,
        "amat_ns": amat_ns,
    }


def compare_aos_vs_soa(config: dict) -> dict:
    if not isinstance(config, dict):
        raise ValueError("config must be a dict")

    line_size = _validate_int(config["line_size_bytes"], "line_size_bytes", 1)
    if (line_size & (line_size - 1)) != 0:
        raise ValueError("line_size_bytes must be a power of two")

    record_count = _validate_int(config["record_count"], "record_count", 0, _MAX_RECORDS)
    hot_bytes = _validate_int(config["hot_field_bytes"], "hot_field_bytes", 1, line_size)
    cold_bytes = _validate_int(config["cold_fields_bytes"], "cold_fields_bytes", 0)
    l1_hit_ns = _validate_float(config["l1_hit_ns"], "l1_hit_ns", True)
    ram_latency_ns = _validate_float(config["ram_latency_ns"], "ram_latency_ns", False)

    aos = _simulate_layout(record_count, hot_bytes, hot_bytes + cold_bytes, line_size, l1_hit_ns, ram_latency_ns)
    soa = _simulate_layout(record_count, hot_bytes, hot_bytes, line_size, l1_hit_ns, ram_latency_ns)

    return {
        "aos": aos,
        "soa": soa,
        "line_reduction_ratio": 1.0 if soa["line_transfers"] == 0 else float(aos["line_transfers"]) / float(soa["line_transfers"]),
        "latency_speedup_ratio": 1.0 if soa["total_latency_ns"] == 0 else float(aos["total_latency_ns"]) / float(soa["total_latency_ns"]),
    }
