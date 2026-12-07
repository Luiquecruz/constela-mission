Simulate static and dynamic two-bit saturating branch predictors over a sequence of branch outcomes and measure mispredictions, flush penalty cycles, and accuracy.

```csharp
public record BranchSimulationResult(int TotalBranches, int Mispredictions, int PenaltyCycles, double Accuracy);

public static class BranchPredictor
{
    public static BranchSimulationResult Simulate(IReadOnlyList<bool> outcomes, string mode, int penaltyCycles);
}
```

Rules:

- **Validation:** `outcomes` must be non-null; `mode` must be `"always-taken"`, `"always-not-taken"`, or `"two-bit"`; `penaltyCycles` must be `>= 0`. Throw `ArgumentNullException` or `ArgumentException` / `ArgumentOutOfRangeException` if any input is invalid.
- **`"always-taken"`:** predicts `true` for every branch.
- **`"always-not-taken"`:** predicts `false` for every branch.
- **`"two-bit"`:** maintains a saturating counter in `[0, 3]` initialized to `1` (weakly not-taken). Predicts `true` iff `state >= 2`. After checking the prediction against the actual `outcome`, updates `state = outcome ? Math.Min(3, state + 1) : Math.Max(0, state - 1)`.
- **Result fields:**
  - `TotalBranches = outcomes.Count`
  - `Mispredictions` = count of branches where `predicted != outcome`
  - `PenaltyCycles` = `checked(mispredictions * penaltyCycles)`
  - `Accuracy` = `TotalBranches == 0 ? 1.0 : (double)(TotalBranches - Mispredictions) / TotalBranches`
