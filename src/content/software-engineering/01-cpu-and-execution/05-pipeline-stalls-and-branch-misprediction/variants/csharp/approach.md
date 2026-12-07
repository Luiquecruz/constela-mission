1. Validate that `outcomes` is non-null, `mode` is one of `"always-taken"`, `"always-not-taken"`, or `"two-bit"`, and `penaltyCycles >= 0`.
2. Initialize `mispredictions = 0` and `state = 1`.
3. Loop through each `actual` boolean in `outcomes`, compute `predicted` (`true`, `false`, or `state >= 2`), increment `mispredictions` on mismatch, and apply saturating `[0, 3]` updates in `"two-bit"` mode.
4. Compute `checked(mispredictions * penaltyCycles)` and `(double)(totalBranches - mispredictions) / totalBranches` (or `1.0` when empty) to return `BranchSimulationResult`.
