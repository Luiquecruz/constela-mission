Simulate static and dynamic two-bit saturating branch predictors over a sequence of branch outcomes and measure mispredictions, flush penalty cycles, and accuracy.

```ts
export type PredictorMode = 'always-taken' | 'always-not-taken' | 'two-bit';

export interface BranchSimulationResult {
  totalBranches: number;
  mispredictions: number;
  penaltyCycles: number;
  accuracy: number;
}

export function simulateBranchPredictor(
  outcomes: boolean[],
  mode: PredictorMode,
  penaltyCycles: number,
): BranchSimulationResult
```

Rules:

- **Validation:** `mode` must be `'always-taken'`, `'always-not-taken'`, or `'two-bit'`; `penaltyCycles` must be a non-negative safe integer (`Number.isSafeInteger(penaltyCycles) && penaltyCycles >= 0`); every item in `outcomes` must be a boolean (rejecting sparse holes as well). Throw an error if any input is invalid.
- **`'always-taken'`:** predicts `true` for every branch.
- **`'always-not-taken'`:** predicts `false` for every branch.
- **`'two-bit'`:** maintains a saturating counter in `[0, 3]` initialized to `1` (weakly not-taken). Predicts `true` iff `state >= 2`. After checking the prediction against the actual `outcome`, updates `state = outcome ? Math.min(3, state + 1) : Math.max(0, state - 1)`.
- **Metrics:**
  - `totalBranches = outcomes.length`
  - `mispredictions`: count of branches where `prediction !== outcome`
  - `penaltyCycles`: `mispredictions * penaltyCycles` (must stay a safe integer)
  - `accuracy`: `totalBranches === 0 ? 1 : (totalBranches - mispredictions) / totalBranches`
