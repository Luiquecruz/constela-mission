1. Validate that `mode` is one of `'always-taken'`, `'always-not-taken'`, or `'two-bit'`, `penaltyCycles` is a non-negative integer, and `outcomes` contains only booleans.
2. Initialize `mispredictions = 0` and the two-bit counter `state = 1`.
3. For each boolean `outcome` in `outcomes`, determine `predicted` according to `mode` (`true`, `false`, or `state >= 2`), increment `mispredictions` when `predicted !== outcome`, and update `state` with saturating bounds `[0, 3]` when in `'two-bit'` mode.
4. Compute `totalPenalty = mispredictions * penaltyCycles` and `accuracy = totalBranches === 0 ? 1 : (totalBranches - mispredictions) / totalBranches`.
