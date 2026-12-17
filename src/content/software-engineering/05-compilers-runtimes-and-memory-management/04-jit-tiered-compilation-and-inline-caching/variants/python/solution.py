from __future__ import annotations

import math


def _check_int(value: object, min_val: int, max_val: int | None, label: str) -> int:
    if not isinstance(value, int) or isinstance(value, bool) or value < min_val:
        raise ValueError(f"{label} invalid")
    if max_val is not None and value > max_val:
        raise ValueError(f"{label} invalid")
    return value


def _check_float(value: object, strictly_positive: bool, label: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"{label} must be numeric")
    f = float(value)
    if not math.isfinite(f):
        raise ValueError(f"{label} must be finite")
    if strictly_positive and f <= 0.0:
        raise ValueError(f"{label} must be > 0")
    if not strictly_positive and f < 0.0:
        raise ValueError(f"{label} must be >= 0")
    return f


def simulate_jit_and_ic(config: dict, events: list[dict]) -> dict:
    if not isinstance(config, dict):
        raise ValueError("config must be a dict")
    if not isinstance(events, list):
        raise ValueError("events must be a list")

    baseline_threshold = _check_int(config.get("baseline_threshold"), 1, None, "baseline_threshold")
    optimize_threshold = _check_int(
        config.get("optimize_threshold"),
        baseline_threshold + 1,
        None,
        "optimize_threshold",
    )
    max_poly = _check_int(config.get("max_polymorphic_shapes"), 1, 8, "max_polymorphic_shapes")

    interp_cost = _check_float(config.get("interpreter_cost_ns"), True, "interpreter_cost_ns")
    base_cost = _check_float(config.get("baseline_cost_ns"), True, "baseline_cost_ns")
    opt_cost = _check_float(config.get("optimized_cost_ns"), True, "optimized_cost_ns")
    ic_hit = _check_float(config.get("ic_hit_penalty_ns"), False, "ic_hit_penalty_ns")
    poly_pen = _check_float(config.get("poly_penalty_ns"), False, "poly_penalty_ns")
    mega_pen = _check_float(config.get("mega_penalty_ns"), False, "mega_penalty_ns")
    deopt_pen = _check_float(config.get("deopt_penalty_ns"), False, "deopt_penalty_ns")

    tier = "interpreter"
    ic_state = "uninitialized"
    shapes: set[str] = set()
    hotness = 0
    speculated_numeric: bool | None = None
    baseline_compiles = 0
    optimized_compiles = 0
    deopt_count = 0
    total_cost = 0.0

    for event in events:
        if not isinstance(event, dict):
            raise ValueError("event must be a dict")
        shape = event.get("shape")
        is_num = event.get("is_numeric_type")
        if not isinstance(shape, str) or len(shape.strip()) == 0:
            raise ValueError("event.shape must be a non-empty string")
        if not isinstance(is_num, bool):
            raise ValueError("event.is_numeric_type must be a bool")

        if ic_state == "megamorphic":
            shapes.add(shape)
            ic_cost = mega_pen
        elif shape in shapes:
            ic_cost = ic_hit if ic_state == "monomorphic" else poly_pen
        else:
            shapes.add(shape)
            ic_cost = mega_pen
            if len(shapes) == 1:
                ic_state = "monomorphic"
            elif len(shapes) <= max_poly:
                ic_state = "polymorphic"
            else:
                ic_state = "megamorphic"

        if tier == "optimized" and is_num != speculated_numeric:
            deopt_count += 1
            tier = "interpreter"
            hotness = 0
            speculated_numeric = None
            tier_cost = deopt_pen + interp_cost
        else:
            if tier == "interpreter":
                tier_cost = interp_cost
            elif tier == "baseline":
                tier_cost = base_cost
            else:
                tier_cost = opt_cost

            hotness += 1
            if tier == "interpreter" and hotness >= baseline_threshold:
                tier = "baseline"
                baseline_compiles += 1
            elif tier == "baseline" and hotness >= optimize_threshold:
                tier = "optimized"
                optimized_compiles += 1
                speculated_numeric = is_num

        total_cost += tier_cost + ic_cost

    return {
        "final_tier": tier,
        "ic_state": ic_state,
        "unique_shape_count": len(shapes),
        "total_calls": len(events),
        "baseline_compiles": baseline_compiles,
        "optimized_compiles": optimized_compiles,
        "deopt_count": deopt_count,
        "total_cost_ns": total_cost,
    }
