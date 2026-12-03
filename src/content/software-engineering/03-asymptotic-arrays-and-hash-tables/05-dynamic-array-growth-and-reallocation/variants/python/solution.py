import math

_MAX_LIMIT = 1_000_000


def _validate_int(value: int, name: str, min_value: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value < min_value or value > _MAX_LIMIT:
        raise ValueError(f"{name} must be an integer between {min_value} and {_MAX_LIMIT}")
    return value


def _simulate_single_policy(target_size: int, initial_capacity: int, growth_factor: float) -> dict[str, int | float]:
    target = _validate_int(target_size, "target_size", 0)
    capacity = _validate_int(initial_capacity, "initial_capacity", 1)
    if isinstance(growth_factor, bool) or not isinstance(growth_factor, (int, float)) or not math.isfinite(growth_factor) or growth_factor <= 1.0:
        raise ValueError("growth_factor must be a finite number greater than 1")

    factor = float(growth_factor)
    size = 0
    total_copied = 0
    resize_count = 0

    for _ in range(target):
        if size == capacity:
            capacity = max(capacity + 1, math.floor(capacity * factor))
            total_copied += size
            resize_count += 1
        size += 1

    wasted_slots = capacity - target
    return {
        "growth_factor": factor,
        "final_capacity": capacity,
        "total_copied_elements": total_copied,
        "resize_count": resize_count,
        "wasted_slots": wasted_slots,
        "wasted_ratio": 0.0 if capacity == 0 else wasted_slots / capacity,
    }


def compare_growth_policies(
    target_size: int,
    initial_capacity: int = 1,
    policies: list[float] | None = None,
) -> list[dict[str, int | float]]:
    active_policies = [1.5, 2.0] if policies is None else policies
    if not isinstance(active_policies, list) or len(active_policies) == 0:
        raise ValueError("policies must be a non-empty list")

    return [_simulate_single_policy(target_size, initial_capacity, factor) for factor in active_policies]


def plan_preallocated_growth(
    target_size: int,
    preallocated_capacity: int,
    growth_factor: float = 2.0,
) -> dict[str, int]:
    result = _simulate_single_policy(target_size, preallocated_capacity, growth_factor)
    return {
        "resize_count": int(result["resize_count"]),
        "total_copied_elements": int(result["total_copied_elements"]),
        "final_capacity": int(result["final_capacity"]),
    }
