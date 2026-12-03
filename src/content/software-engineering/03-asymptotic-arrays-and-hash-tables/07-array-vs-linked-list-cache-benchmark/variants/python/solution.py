import math
from typing import Iterable

_MAX_ITEMS = 100_000


def _validate_int(value: int, name: str, min_value: int, max_value: int | None = None) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value < min_value:
        raise ValueError(f"{name} must be an integer >= {min_value}")
    if max_value is not None and value > max_value:
        raise ValueError(f"{name} must be <= {max_value}")
    return value


def _validate_float(value: float, name: str, min_exclusive: bool) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f"{name} must be a finite number")
    num = float(value)
    if (min_exclusive and num <= 0.0) or (not min_exclusive and num < 0.0):
        raise ValueError(f"{name} out of range")
    return num


def _measure_stream(
    accesses: int,
    addresses: Iterable[int],
    line_size_bytes: int,
    l1_hit_ns: float,
    ram_latency_ns: float,
) -> dict[str, int | float]:
    line_transfers = 0
    coalesced_hits = 0
    prev_line: int | None = None

    for addr in addresses:
        line = addr // line_size_bytes
        if prev_line is None or line != prev_line:
            line_transfers += 1
            prev_line = line
        else:
            coalesced_hits += 1

    total_latency_ns = accesses * l1_hit_ns + line_transfers * ram_latency_ns
    return {
        "accesses": accesses,
        "line_transfers": line_transfers,
        "coalesced_hits": coalesced_hits,
        "total_latency_ns": total_latency_ns,
        "amat_ns": 0.0 if accesses == 0 else total_latency_ns / accesses,
    }


def compare_traversal_locality(config: dict) -> dict:
    if not isinstance(config, dict):
        raise ValueError("config must be a dict")

    item_count = _validate_int(config["item_count"], "item_count", 0, _MAX_ITEMS)
    element_bytes = _validate_int(config["array_element_bytes"], "array_element_bytes", 1)
    line_size_bytes = _validate_int(config["line_size_bytes"], "line_size_bytes", 1)
    if (line_size_bytes & (line_size_bytes - 1)) != 0:
        raise ValueError("line_size_bytes must be a power of two")

    l1_hit_ns = _validate_float(config["l1_hit_ns"], "l1_hit_ns", True)
    ram_latency_ns = _validate_float(config["ram_latency_ns"], "ram_latency_ns", False)

    linked_addresses = config["linked_node_addresses"]
    if not isinstance(linked_addresses, list) or len(linked_addresses) != item_count:
        raise ValueError("linked_node_addresses must be a list of length item_count")
    for addr in linked_addresses:
        _validate_int(addr, "address", 0)

    array_result = _measure_stream(
        item_count,
        (i * element_bytes for i in range(item_count)),
        line_size_bytes,
        l1_hit_ns,
        ram_latency_ns,
    )
    linked_result = _measure_stream(
        item_count,
        linked_addresses,
        line_size_bytes,
        l1_hit_ns,
        ram_latency_ns,
    )
    speedup_ratio = (
        1.0
        if array_result["total_latency_ns"] == 0
        else float(linked_result["total_latency_ns"]) / float(array_result["total_latency_ns"])
    )

    return {
        "array_result": array_result,
        "linked_list_result": linked_result,
        "speedup_ratio": speedup_ratio,
    }
