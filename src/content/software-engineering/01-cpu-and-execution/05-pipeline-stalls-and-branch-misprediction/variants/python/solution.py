VALID_MODES = {"always-taken", "always-not-taken", "two-bit"}


def simulate_branch_predictor(
    outcomes: list[bool],
    mode: str,
    penalty_cycles: int,
) -> dict[str, int | float]:
    if not isinstance(outcomes, list) or any(not isinstance(item, bool) for item in outcomes):
        raise ValueError("outcomes must be a list of booleans")
    if mode not in VALID_MODES:
        raise ValueError(f"unknown predictor mode: {mode}")
    if not isinstance(penalty_cycles, int) or isinstance(penalty_cycles, bool) or penalty_cycles < 0:
        raise ValueError(f"penalty_cycles must be a non-negative integer, got {penalty_cycles}")

    mispredictions = 0
    state = 1

    for actual in outcomes:
        if mode == "always-taken":
            predicted = True
        elif mode == "always-not-taken":
            predicted = False
        else:
            predicted = state >= 2

        if predicted != actual:
            mispredictions += 1

        if mode == "two-bit":
            state = min(3, state + 1) if actual else max(0, state - 1)

    total_branches = len(outcomes)
    total_penalty = mispredictions * penalty_cycles
    accuracy = 1.0 if total_branches == 0 else (total_branches - mispredictions) / total_branches

    return {
        "total_branches": total_branches,
        "mispredictions": mispredictions,
        "penalty_cycles": total_penalty,
        "accuracy": accuracy,
    }


if __name__ == "__main__":
    print(simulate_branch_predictor([True, True, True, False, True], "two-bit", 4))
