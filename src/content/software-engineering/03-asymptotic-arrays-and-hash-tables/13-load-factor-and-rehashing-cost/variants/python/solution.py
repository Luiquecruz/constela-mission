import math

_MAX_CAPACITY = 100_000


def _validate_float(value: float, name: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f"{name} must be a finite number")
    return float(value)


def simulate_rehashing(keys: list[str], config: dict) -> dict:
    if not isinstance(keys, list):
        raise ValueError("keys must be a list")
    if not isinstance(config, dict):
        raise ValueError("config must be a dict")

    initial_capacity = config["initial_capacity"]
    if isinstance(initial_capacity, bool) or not isinstance(initial_capacity, int) or initial_capacity < 1 or initial_capacity > _MAX_CAPACITY:
        raise ValueError("initial_capacity must be an integer between 1 and 100,000")

    max_load = _validate_float(config["max_load_factor"], "max_load_factor")
    if max_load <= 0.0 or max_load > 1.0:
        raise ValueError("max_load_factor must be in (0, 1]")

    growth_factor = _validate_float(config.get("growth_factor", 2.0), "growth_factor")
    if growth_factor <= 1.0:
        raise ValueError("growth_factor must be greater than 1")

    seen: set[str] = set()
    capacity = initial_capacity
    rehash_count = 0
    total_rehashed = 0
    max_single = 0

    for key in keys:
        if not isinstance(key, str):
            raise ValueError("every key must be a str")
        if key in seen:
            continue

        size_before = len(seen)
        while (size_before + 1) / capacity > max_load:
            capacity = max(capacity + 1, math.floor(capacity * growth_factor))
            rehash_count += 1
            total_rehashed += size_before
            if size_before > max_single:
                max_single = size_before
        seen.add(key)

    return {
        "unique_keys": len(seen),
        "final_capacity": capacity,
        "final_load_factor": len(seen) / capacity,
        "rehash_count": rehash_count,
        "total_rehashed_entries": total_rehashed,
        "max_single_rehash_entries": max_single,
    }


def estimate_expected_probes(load_factor: float) -> dict[str, float]:
    alpha = _validate_float(load_factor, "load_factor")
    if alpha < 0.0 or alpha >= 1.0:
        raise ValueError("load_factor must be in [0, 1)")
    gap = 1.0 - alpha
    return {
        "chaining_avg": 1.0 + alpha / 2.0,
        "linear_probing_hit_avg": 0.5 * (1.0 + 1.0 / gap),
        "linear_probing_miss_avg": 0.5 * (1.0 + 1.0 / (gap * gap)),
    }
