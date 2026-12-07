1. Validate that `mode` is in `{"always-taken", "always-not-taken", "two-bit"}`, `penalty_cycles` is a non-negative strict `int`, and `outcomes` contains only `bool` entries.
2. Initialize `mispredictions = 0` and `state = 1`.
3. For each `actual` in `outcomes`, compute `predicted` (`True`, `False`, or `state >= 2`), increment `mispredictions` when `predicted != actual`, and update `state` within `[0, 3]` when in `"two-bit"` mode.
4. Compute `total_penalty = mispredictions * penalty_cycles` and `accuracy = 1.0 if total_branches == 0 else (total_branches - mispredictions) / total_branches`.
