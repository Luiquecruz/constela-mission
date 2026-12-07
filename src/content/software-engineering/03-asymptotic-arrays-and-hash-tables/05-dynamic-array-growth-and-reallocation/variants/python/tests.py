# beginner mistake: taking floor(capacity * growth_factor) without max(capacity + 1, ...), stalling capacity at 1
@test("grows small initial capacities cleanly across fractional factors")
def _():
    one_and_half, doubling = mod.compare_growth_policies(10, 1, [1.5, 2.0])
    assert one_and_half["growth_factor"] == approx(1.5, abs=1e-9, rel=0)
    assert one_and_half["final_capacity"] == 13
    assert one_and_half["total_copied_elements"] == 25
    assert one_and_half["resize_count"] == 6
    assert one_and_half["wasted_slots"] == 3
    assert one_and_half["wasted_ratio"] == approx(3 / 13, abs=1e-9, rel=0)

    assert doubling["growth_factor"] == approx(2.0, abs=1e-9, rel=0)
    assert doubling["final_capacity"] == 16
    assert doubling["total_copied_elements"] == 15
    assert doubling["resize_count"] == 4
    assert doubling["wasted_slots"] == 6
    assert doubling["wasted_ratio"] == approx(0.375, abs=1e-9, rel=0)


@test("eliminates copies when preallocated capacity fits target size")
def _():
    assert mod.plan_preallocated_growth(10, 10, 2.0) == {
        "resize_count": 0,
        "total_copied_elements": 0,
        "final_capacity": 10,
    }
    assert mod.plan_preallocated_growth(10, 4, 2.0) == {
        "resize_count": 2,
        "total_copied_elements": 12,
        "final_capacity": 16,
    }


@test("handles zero target size without triggering any resize")
def _():
    res = mod.compare_growth_policies(0, 4, [2.0])[0]
    assert res["final_capacity"] == 4
    assert res["total_copied_elements"] == 0
    assert res["resize_count"] == 0
    assert res["wasted_slots"] == 4
    assert res["wasted_ratio"] == approx(1.0, abs=1e-9, rel=0)


@test("rejects empty policy lists, invalid counts, and non growing factors")
async def _():
    await capture_error(lambda: mod.compare_growth_policies(10, 1, []))
    await capture_error(lambda: mod.compare_growth_policies(-1, 1, [2.0]))
    await capture_error(lambda: mod.compare_growth_policies(10, 0, [2.0]))
    await capture_error(lambda: mod.compare_growth_policies(10, 1, [1.0]))
    await capture_error(lambda: mod.plan_preallocated_growth(10, 0, 2.0))
    await capture_error(lambda: mod.compare_growth_policies(True, 1, [2.0]))
