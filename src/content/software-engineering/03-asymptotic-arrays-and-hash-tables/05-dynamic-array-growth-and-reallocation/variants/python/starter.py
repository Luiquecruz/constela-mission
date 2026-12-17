def compare_growth_policies(
    target_size: int,
    initial_capacity: int = 1,
    policies: list[float] | None = None,
) -> list[dict[str, int | float]]:
    # TODO: validate inputs, simulate each growth factor cleanly, and return policy metrics
    return []


def plan_preallocated_growth(
    target_size: int,
    preallocated_capacity: int,
    growth_factor: float = 2.0,
) -> dict[str, int]:
    # TODO: simulate growth starting from preallocated_capacity
    return {"resize_count": 0, "total_copied_elements": 0, "final_capacity": 0}
