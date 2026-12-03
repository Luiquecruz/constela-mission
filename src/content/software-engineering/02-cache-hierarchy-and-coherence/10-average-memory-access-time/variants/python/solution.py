import math


def _require_finite(value: float, name: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f"{name} must be a finite number")
    return float(value)


def compute_amat(levels: list[dict], ram_latency_ns: float) -> dict:
    if not isinstance(levels, list) or len(levels) == 0:
        raise ValueError("levels must be a non-empty list")
    ram_ns = _require_finite(ram_latency_ns, "ram_latency_ns")
    if ram_ns < 0:
        raise ValueError("ram_latency_ns must be non-negative")

    reach = 1.0
    amat_ns = 0.0
    breakdown: list[dict] = []

    for level in levels:
        if not isinstance(level, dict):
            raise ValueError("each level must be a dict")
        name = level.get("name")
        if not isinstance(name, str) or len(name.strip()) == 0:
            raise ValueError("level name must be a non-empty string")
        hit_time = _require_finite(level.get("hit_time_ns"), "hit_time_ns")
        if hit_time < 0:
            raise ValueError("hit_time_ns must be non-negative")
        miss_rate = _require_finite(level.get("miss_rate"), "miss_rate")
        if miss_rate < 0.0 or miss_rate > 1.0:
            raise ValueError("miss_rate must be between 0 and 1")

        contribution = reach * hit_time
        breakdown.append({"name": name, "contribution_ns": contribution})
        amat_ns += contribution
        reach *= miss_rate

    ram_contribution = reach * ram_ns
    breakdown.append({"name": "RAM", "contribution_ns": ram_contribution})
    amat_ns += ram_contribution

    return {"amat_ns": amat_ns, "breakdown": breakdown}
