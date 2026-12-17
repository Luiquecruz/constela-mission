def _require_non_neg_int(value: int, name: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value < 0:
        raise ValueError(f"{name} must be a non-negative integer")
    return value


def _require_power_of_two(value: int, name: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value < 1:
        raise ValueError(f"{name} must be a positive integer")
    if (value & (value - 1)) != 0:
        raise ValueError(f"{name} must be a power of two")
    return value


def _validate_config(config: dict[str, int]) -> tuple[int, int, int, int]:
    if not isinstance(config, dict):
        raise ValueError("config must be a dict")
    for key in ("cache_size_bytes", "line_size_bytes", "ways"):
        if key not in config:
            raise ValueError(f"missing config key: {key}")
    cache_size = _require_power_of_two(config["cache_size_bytes"], "cache_size_bytes")
    line_size = _require_power_of_two(config["line_size_bytes"], "line_size_bytes")
    ways = _require_power_of_two(config["ways"], "ways")
    if cache_size < line_size * ways:
        raise ValueError("cache_size_bytes must be at least line_size_bytes * ways")
    set_count = cache_size // (line_size * ways)
    return cache_size, line_size, ways, set_count


def decode_cache_address(address: int, config: dict[str, int]) -> dict[str, int]:
    _, line_size, _, set_count = _validate_config(config)
    addr = _require_non_neg_int(address, "address")
    line_index = addr // line_size
    offset = addr % line_size
    set_index = line_index % set_count
    tag = line_index // set_count
    return {
        "tag": tag,
        "set_index": set_index,
        "offset": offset,
        "set_count": set_count,
    }


def detect_set_conflicts(addresses: list[int], config: dict[str, int]) -> dict[str, int | list[int]]:
    _, _, ways, _ = _validate_config(config)
    if not isinstance(addresses, list):
        raise ValueError("addresses must be a list")

    sets: dict[int, set[int]] = {}
    for address in addresses:
        decoded = decode_cache_address(address, config)
        sets.setdefault(decoded["set_index"], set()).add(decoded["tag"])

    max_occupancy = max((len(tags) for tags in sets.values()), default=0)
    conflicting_sets = sorted(set_idx for set_idx, tags in sets.items() if len(tags) > ways)
    return {
        "max_occupancy": max_occupancy,
        "conflicting_sets": conflicting_sets,
    }
