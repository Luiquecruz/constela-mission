# beginner mistake: omitting existing element copies during resize and charging only one write per append
@test("accounts for geometric growth copies and amortized cost")
def _():
    result = mod.simulate_amortized_appends(8, 1, 2.0)
    assert result["final_size"] == 8
    assert result["final_capacity"] == 8
    assert result["total_writes"] == 15
    assert result["resize_count"] == 3
    assert result["max_single_append_cost"] == 5
    assert result["amortized_cost"] == approx(1.875, abs=1e-9, rel=0)


@test("computes accounting credit balance across resizing spikes")
def _():
    sufficient = mod.accounting_balance(16, 3.0, 1)
    assert sufficient["min_balance"] == approx(0.0, abs=1e-9, rel=0)
    assert sufficient["final_balance"] == approx(17.0, abs=1e-9, rel=0)
    assert sufficient["is_sufficient"] is True

    insufficient = mod.accounting_balance(16, 2.0, 1)
    assert insufficient["min_balance"] == approx(-6.0, abs=1e-9, rel=0)
    assert insufficient["final_balance"] == approx(1.0, abs=1e-9, rel=0)
    assert insufficient["is_sufficient"] is False


@test("handles empty appends and fractional growth factors")
def _():
    assert mod.simulate_amortized_appends(0, 4, 2.0) == {
        "final_size": 0,
        "final_capacity": 4,
        "total_writes": 0,
        "resize_count": 0,
        "max_single_append_cost": 0,
        "amortized_cost": 0.0,
    }

    fractional = mod.simulate_amortized_appends(6, 2, 1.5)
    assert fractional["final_capacity"] == 6
    assert fractional["total_writes"] == 15
    assert fractional["resize_count"] == 3
    assert fractional["amortized_cost"] == approx(2.5, abs=1e-9, rel=0)


@test("rejects invalid counts, capacities, and non growing factors")
async def _():
    await capture_error(lambda: mod.simulate_amortized_appends(-1))
    await capture_error(lambda: mod.simulate_amortized_appends(5, 0))
    await capture_error(lambda: mod.simulate_amortized_appends(5, 1, 1.0))
    await capture_error(lambda: mod.accounting_balance(5, -1.0))
    await capture_error(lambda: mod.simulate_amortized_appends(True))
