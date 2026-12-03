def simulate_branch_predictor(
    outcomes: list[bool],
    mode: str,
    penalty_cycles: int,
) -> dict[str, int | float]:
    # TODO: validate mode, non-negative penalty_cycles, and boolean outcomes
    # TODO: implement 'always-taken', 'always-not-taken', and two-bit saturating counter (0..3, init 1)
    _ = (mode, penalty_cycles)
    total_branches = len(outcomes)
    return {
        "total_branches": total_branches,
        "mispredictions": 0,
        "penalty_cycles": 0,
        "accuracy": 1.0,
    }


if __name__ == "__main__":
    print(simulate_branch_predictor([True, True, True, False, True], "two-bit", 4))
