Implement `JitProfiler.SimulateJitAndIc(JitConfig config, IReadOnlyList<CallEvent> events)` in C#:

- **Records**:
  - `JitConfig(int BaselineThreshold, int OptimizeThreshold, int MaxPolymorphicShapes, double InterpreterCostNs, double BaselineCostNs, double OptimizedCostNs, double IcHitPenaltyNs, double PolyPenaltyNs, double MegaPenaltyNs, double DeoptPenaltyNs)`
  - `CallEvent(string Shape, bool IsNumericType)`
  - `JitSimulationResult(string FinalTier, string IcState, int UniqueShapeCount, int TotalCalls, int BaselineCompiles, int OptimizedCompiles, int DeoptCount, double TotalCostNs)`
- **Validation**: non-null `config` & `events`, `BaselineThreshold >= 1`, `OptimizeThreshold > BaselineThreshold`, `1 <= MaxPolymorphicShapes <= 8`, finite execution costs `> 0` and penalties `>= 0`, non-empty trimmed `Shape`.
- **Rules**: Inline cache tracks `"uninitialized" -> "monomorphic" -> "polymorphic" -> "megamorphic"` (`> MaxPolymorphicShapes` shapes stays permanently `"megamorphic"` and pays `MegaPenaltyNs`). Tier tracks `"interpreter" -> "baseline" -> "optimized"`; numeric-type mismatch in `"optimized"` increments `DeoptCount`, resets `hotness = 0`, drops to `"interpreter"`, and adds `DeoptPenaltyNs + InterpreterCostNs`.
