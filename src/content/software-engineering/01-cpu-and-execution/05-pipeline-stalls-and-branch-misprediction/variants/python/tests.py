@test("predicts static always-taken and always-not-taken streams")
def _():
    taken = mod.simulate_branch_predictor([True, False, True, True], "always-taken", 3)
    assert taken == {"total_branches": 4, "mispredictions": 1, "penalty_cycles": 3, "accuracy": 0.75}

    not_taken = mod.simulate_branch_predictor([True, False, True, True], "always-not-taken", 3)
    assert not_taken == {"total_branches": 4, "mispredictions": 3, "penalty_cycles": 9, "accuracy": 0.25}


@test("warms up a two-bit predictor on a repeating taken loop")
def _():
    result = mod.simulate_branch_predictor([True, True, True, True], "two-bit", 4)
    assert result["total_branches"] == 4
    assert result["mispredictions"] == 1
    assert result["penalty_cycles"] == 4
    assert result["accuracy"] == approx(0.75, abs=1e-9, rel=0)


# beginner mistake: flipping a dynamic predictor after one contrary outcome instead of using 2-bit hysteresis
@test("absorbs a single loop exit without flipping the next prediction")
def _():
    result = mod.simulate_branch_predictor([True, True, True, False, True, True], "two-bit", 3)
    assert result["total_branches"] == 6
    assert result["mispredictions"] == 2
    assert result["penalty_cycles"] == 6
    assert result["accuracy"] == approx(4 / 6, abs=1e-9, rel=0)


@test("computes total flush penalty cycles and accuracy")
def _():
    empty = mod.simulate_branch_predictor([], "two-bit", 5)
    assert empty == {"total_branches": 0, "mispredictions": 0, "penalty_cycles": 0, "accuracy": 1.0}

    alternating = mod.simulate_branch_predictor([True, False, True, False], "two-bit", 6)
    assert alternating == {"total_branches": 4, "mispredictions": 4, "penalty_cycles": 24, "accuracy": 0.0}


@test("rejects invalid predictor modes and negative penalties")
async def _():
    await capture_error(lambda: mod.simulate_branch_predictor([True], "one-bit", 3))
    await capture_error(lambda: mod.simulate_branch_predictor([True], "two-bit", -1))
    await capture_error(lambda: mod.simulate_branch_predictor([True], "two-bit", True))
