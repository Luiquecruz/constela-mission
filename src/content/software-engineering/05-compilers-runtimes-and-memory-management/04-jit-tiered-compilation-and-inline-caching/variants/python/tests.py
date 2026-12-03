BASE_CONFIG = {
    "baseline_threshold": 2,
    "optimize_threshold": 4,
    "max_polymorphic_shapes": 3,
    "interpreter_cost_ns": 50.0,
    "baseline_cost_ns": 15.0,
    "optimized_cost_ns": 3.0,
    "ic_hit_penalty_ns": 1.0,
    "poly_penalty_ns": 6.0,
    "mega_penalty_ns": 25.0,
    "deopt_penalty_ns": 100.0,
}


@test("promotes stable hot loops through baseline and optimizing tiers with monomorphic caching")
def _():
    events = [{"shape": "Point2D", "is_numeric_type": True} for _ in range(6)]
    res = mod.simulate_jit_and_ic(BASE_CONFIG, events)

    assert res == {
        "final_tier": "optimized",
        "ic_state": "monomorphic",
        "unique_shape_count": 1,
        "total_calls": 6,
        "baseline_compiles": 1,
        "optimized_compiles": 1,
        "deopt_count": 0,
        "total_cost_ns": approx(166.0, abs=1e-9, rel=0),
    }


@test("deoptimizes back to interpreter when runtime value types change")
def _():
    events = [
        {"shape": "Order", "is_numeric_type": True},
        {"shape": "Order", "is_numeric_type": True},
        {"shape": "Order", "is_numeric_type": True},
        {"shape": "Order", "is_numeric_type": True},
        {"shape": "Order", "is_numeric_type": False},
        {"shape": "Order", "is_numeric_type": False},
    ]
    res = mod.simulate_jit_and_ic(BASE_CONFIG, events)

    assert res["deopt_count"] == 1
    assert res["final_tier"] == "interpreter"
    assert res["total_calls"] == 6
    assert res["total_cost_ns"] == approx(360.0, abs=1e-9, rel=0)


# beginner mistake: keeping polymorphic state instead of degrading to megamorphic once unique shapes exceed the limit
@test("degrades call sites from polymorphic to megamorphic past the shape limit")
def _():
    events = [
        {"shape": "S1", "is_numeric_type": True},
        {"shape": "S2", "is_numeric_type": True},
        {"shape": "S2", "is_numeric_type": True},
        {"shape": "S3", "is_numeric_type": True},
        {"shape": "S4", "is_numeric_type": True},
        {"shape": "S1", "is_numeric_type": True},
    ]
    res = mod.simulate_jit_and_ic(BASE_CONFIG, events)

    assert res["ic_state"] == "megamorphic"
    assert res["unique_shape_count"] == 4
    assert res["total_cost_ns"] == approx(267.0, abs=1e-9, rel=0)


@test("rejects invalid tier thresholds, negative latencies, and empty shape names")
async def _():
    await capture_error(lambda: mod.simulate_jit_and_ic({**BASE_CONFIG, "baseline_threshold": 0}, []))
    await capture_error(lambda: mod.simulate_jit_and_ic({**BASE_CONFIG, "optimize_threshold": 2}, []))
    await capture_error(lambda: mod.simulate_jit_and_ic({**BASE_CONFIG, "ic_hit_penalty_ns": -1.0}, []))
    await capture_error(
        lambda: mod.simulate_jit_and_ic(BASE_CONFIG, [{"shape": "   ", "is_numeric_type": True}])
    )
