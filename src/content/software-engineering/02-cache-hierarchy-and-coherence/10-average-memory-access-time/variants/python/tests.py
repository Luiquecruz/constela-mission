@test("computes single-level cache access time with memory penalty")
def _():
    report = mod.compute_amat([{"name": "L1", "hit_time_ns": 1, "miss_rate": 0.05}], 100)
    assert report["amat_ns"] == approx(6.0, abs=1e-9, rel=0)
    assert len(report["breakdown"]) == 2


@test("chains nested penalties across three cache levels and memory")
def _():
    report = mod.compute_amat(
        [
            {"name": "L1", "hit_time_ns": 1, "miss_rate": 0.05},
            {"name": "L2", "hit_time_ns": 4, "miss_rate": 0.2},
            {"name": "L3", "hit_time_ns": 15, "miss_rate": 0.25},
        ],
        100,
    )
    assert report["amat_ns"] == approx(1.6, abs=1e-9, rel=0)


# beginner mistake: adding local miss rates flatly instead of multiplying upstream reach probabilities
@test("multiplies cumulative miss rates instead of adding flat rates")
def _():
    report = mod.compute_amat(
        [
            {"name": "L1", "hit_time_ns": 1, "miss_rate": 0.1},
            {"name": "L2", "hit_time_ns": 5, "miss_rate": 0.2},
        ],
        100,
    )
    assert report["amat_ns"] == approx(3.5, abs=1e-9, rel=0)


@test("reports per-level latency contributions summing to total time")
def _():
    report = mod.compute_amat(
        [
            {"name": "L1", "hit_time_ns": 1, "miss_rate": 0.05},
            {"name": "L2", "hit_time_ns": 4, "miss_rate": 0.2},
            {"name": "L3", "hit_time_ns": 15, "miss_rate": 0.25},
        ],
        100,
    )
    assert [entry["name"] for entry in report["breakdown"]] == ["L1", "L2", "L3", "RAM"]
    assert report["breakdown"][0]["contribution_ns"] == approx(1.0, abs=1e-9, rel=0)
    assert report["breakdown"][1]["contribution_ns"] == approx(0.2, abs=1e-9, rel=0)
    assert report["breakdown"][2]["contribution_ns"] == approx(0.15, abs=1e-9, rel=0)
    assert report["breakdown"][3]["contribution_ns"] == approx(0.25, abs=1e-9, rel=0)
    assert sum(entry["contribution_ns"] for entry in report["breakdown"]) == approx(report["amat_ns"], abs=1e-9, rel=0)


@test("rejects empty hierarchies and out-of-range miss rates")
async def _():
    await capture_error(lambda: mod.compute_amat([], 100))
    await capture_error(lambda: mod.compute_amat([{"name": "L1", "hit_time_ns": 1, "miss_rate": 1.2}], 100))
    await capture_error(lambda: mod.compute_amat([{"name": "L1", "hit_time_ns": -1, "miss_rate": 0.1}], 100))
    await capture_error(lambda: mod.compute_amat([{"name": "L1", "hit_time_ns": 1, "miss_rate": True}], 100))
    await capture_error(lambda: mod.compute_amat([{"name": "L1", "hit_time_ns": 1, "miss_rate": 0.1}], -5))
