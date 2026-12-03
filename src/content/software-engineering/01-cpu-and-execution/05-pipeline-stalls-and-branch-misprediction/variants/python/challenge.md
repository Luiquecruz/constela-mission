Simulate static and dynamic two-bit saturating branch predictors over a sequence of branch outcomes and measure mispredictions, flush penalty cycles, and accuracy.

```python
def simulate_branch_predictor(
    outcomes: list[bool],
    mode: str,
    penalty_cycles: int,
) -> dict[str, int | float]: ...
```

Rules:

- **Validation:** `mode` must be `"always-taken"`, `"always-not-taken"`, or `"two-bit"`; `penalty_cycles` must be a non-negative strict `int` (not a `bool`); every item in `outcomes` must be a `bool`. Raise `ValueError` if any input is invalid.
- **`"always-taken"`:** predicts `True` for every branch.
- **`"always-not-taken"`:** predicts `False` for every branch.
- **`"two-bit"`:** maintains a saturating counter in `[0, 3]` initialized to `1` (weakly not-taken). Predicts `True` iff `state >= 2`. After checking the prediction against the actual `outcome`, updates `state = min(3, state + 1)` when `outcome` is `True` or `max(0, state - 1)` when `False`.
- **Return dict:** `{"total_branches": int, "mispredictions": int, "penalty_cycles": int, "accuracy": float}` where:
  - `total_branches = len(outcomes)`
  - `mispredictions` = count of branches where `prediction != outcome`
  - `penalty_cycles` = `mispredictions * penalty_cycles`
  - `accuracy` = `1.0` if `total_branches == 0` else `(total_branches - mispredictions) / total_branches`
