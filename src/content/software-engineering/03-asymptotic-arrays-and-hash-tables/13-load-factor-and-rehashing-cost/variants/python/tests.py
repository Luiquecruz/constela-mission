# beginner mistake: treating duplicate key updates as new entries that grow size and trigger extra rehashes
@test("ignores duplicate key updates when tracking load factor and rehashes")
def _():
    result = mod.simulate_rehashing(
        ["a", "b", "c", "a", "b", "c", "d", "e"],
        {"initial_capacity": 4, "max_load_factor": 0.75, "growth_factor": 2.0},
    )
    assert result["unique_keys"] == 5
    assert result["final_capacity"] == 8
    assert result["final_load_factor"] == approx(0.625, abs=1e-9, rel=0)
    assert result["rehash_count"] == 1
    assert result["total_rehashed_entries"] == 3
    assert result["max_single_rehash_entries"] == 3


@test("handles cascading growth thresholds and empty key lists")
def _():
    assert mod.simulate_rehashing([], {"initial_capacity": 4, "max_load_factor": 0.75}) == {
        "unique_keys": 0,
        "final_capacity": 4,
        "final_load_factor": 0.0,
        "rehash_count": 0,
        "total_rehashed_entries": 0,
        "max_single_rehash_entries": 0,
    }

    low_load = mod.simulate_rehashing(["k1", "k2", "k3"], {
        "initial_capacity": 1,
        "max_load_factor": 0.5,
        "growth_factor": 2.0,
    })
    assert low_load["unique_keys"] == 3
    assert low_load["final_capacity"] == 8
    assert low_load["rehash_count"] == 3
    assert low_load["total_rehashed_entries"] == 3


@test("computes analytical expected probes across load factors")
def _():
    half = mod.estimate_expected_probes(0.5)
    assert half["chaining_avg"] == approx(1.25, abs=1e-9, rel=0)
    assert half["linear_probing_hit_avg"] == approx(1.5, abs=1e-9, rel=0)
    assert half["linear_probing_miss_avg"] == approx(2.5, abs=1e-9, rel=0)

    high = mod.estimate_expected_probes(0.8)
    assert high["chaining_avg"] == approx(1.4, abs=1e-9, rel=0)
    assert high["linear_probing_hit_avg"] == approx(3.0, abs=1e-9, rel=0)
    assert high["linear_probing_miss_avg"] == approx(13.0, abs=1e-9, rel=0)


@test("rejects invalid capacities, load bounds, and sparse key arrays")
async def _():
    await capture_error(lambda: mod.simulate_rehashing(["a"], {"initial_capacity": 0, "max_load_factor": 0.75}))
    await capture_error(lambda: mod.simulate_rehashing(["a"], {"initial_capacity": 4, "max_load_factor": 1.5}))
    await capture_error(lambda: mod.simulate_rehashing(["a"], {"initial_capacity": True, "max_load_factor": 0.75}))
    await capture_error(lambda: mod.estimate_expected_probes(1.0))
    await capture_error(lambda: mod.estimate_expected_probes(-0.1))
    await capture_error(lambda: mod.estimate_expected_probes(False))
