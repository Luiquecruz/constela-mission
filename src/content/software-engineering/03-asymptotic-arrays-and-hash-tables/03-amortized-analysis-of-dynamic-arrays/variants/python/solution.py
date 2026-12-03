import math

_MAX_LIMIT = 1_000_000


def _validate_int(value: int, name: str, min_value: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value < min_value or value > _MAX_LIMIT:
        raise ValueError(f"{name} must be an integer between {min_value} and {_MAX_LIMIT}")
    return value


def _validate_float(value: float, name: str, min_exclusive: bool, min_value: float) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f"{name} must be a finite number")
    numeric = float(value)
    if min_exclusive:
        if numeric <= min_value:
            raise ValueError(f"{name} must be greater than {min_value}")
    elif numeric < min_value:
        raise ValueError(f"{name} must be at least {min_value}")
    return numeric


def simulate_amortized_appends(
    append_count: int,
    initial_capacity: int = 1,
    growth_factor: float = 2.0,
) -> dict[str, int | float]:
    count = _validate_int(append_count, "append_count", 0)
    capacity = _validate_int(initial_capacity, "initial_capacity", 1)
    factor = _validate_float(growth_factor, "growth_factor", True, 1.0)

    size = 0
    total_writes = 0
    resize_count = 0
    max_single_append_cost = 0

    for _ in range(count):
        step_cost = 1
        if size == capacity:
            capacity = max(capacity + 1, math.floor(capacity * factor))
            step_cost = size + 1
            resize_count += 1
        size += 1
        total_writes += step_cost
        if step_cost > max_single_append_cost:
            max_single_append_cost = step_cost

    return {
        "final_size": size,
        "final_capacity": capacity,
        "total_writes": total_writes,
        "resize_count": resize_count,
        "max_single_append_cost": max_single_append_cost,
        "amortized_cost": 0.0 if count == 0 else total_writes / count,
    }


def accounting_balance(
    append_count: int,
    credit_per_append: float,
    initial_capacity: int = 1,
) -> dict[str, float | bool]:
    count = _validate_int(append_count, "append_count", 0)
    capacity = _validate_int(initial_capacity, "initial_capacity", 1)
    credit = _validate_float(credit_per_append, "credit_per_append", False, 0.0)

    size = 0
    balance = 0.0
    min_balance = 0.0

    for _ in range(count):
        step_cost = 1
        if size == capacity:
            capacity *= 2
            step_cost = size + 1
        size += 1
        balance += credit - step_cost
        if balance < min_balance:
            min_balance = balance

    return {
        "min_balance": min_balance,
        "final_balance": balance,
        "is_sufficient": min_balance >= 0.0,
    }
