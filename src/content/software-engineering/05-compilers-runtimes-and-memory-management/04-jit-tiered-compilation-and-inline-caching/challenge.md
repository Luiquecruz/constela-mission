Implement `simulateJitAndIc(config: JitConfig, events: CallEvent[]): JitSimulationResult` in TypeScript to model tiered JIT warm-up, speculative deoptimization, and inline cache degradation:

- **Validation**:
  - `baselineThreshold` integer `>= 1`; `optimizeThreshold` integer `> baselineThreshold`; `maxPolymorphicShapes` integer `1..8`.
  - `interpreterCostNs`, `baselineCostNs`, `optimizedCostNs` finite numbers `> 0`; `icHitPenaltyNs`, `polyPenaltyNs`, `megaPenaltyNs`, `deoptPenaltyNs` finite numbers `>= 0`.
  - Every `CallEvent` has non-empty trimmed `shape: string` and boolean `isNumericType`.
- **Per-Event Rules**:
  1. **Inline Cache (`icState`)**: starts `'uninitialized'`.
     - If already `'megamorphic'`, record `shape` in unique set and pay `megaPenaltyNs`.
     - Else if `shape` is already cached, pay `icHitPenaltyNs` when `'monomorphic'` or `polyPenaltyNs` when `'polymorphic'`.
     - Else pay `megaPenaltyNs` (IC miss), cache `shape`, and transition: `1` unique shape -> `'monomorphic'`, `2..maxPolymorphicShapes` -> `'polymorphic'`, `> maxPolymorphicShapes` -> `'megamorphic'`.
  2. **Execution Tier & Deoptimization**: starts `'interpreter'`, `hotness = 0`, `speculatedNumeric = null`.
     - If `tier === 'optimized'` and `event.isNumericType !== speculatedNumeric`: `deoptCount += 1`, drop `tier = 'interpreter'`, reset `hotness = 0`, set `speculatedNumeric = null`, and pay `deoptPenaltyNs + interpreterCostNs`.
     - Otherwise pay the current tier execution cost, increment `hotness += 1`, promote `'interpreter' -> 'baseline'` when `hotness >= baselineThreshold` (`baselineCompiles += 1`), and promote `'baseline' -> 'optimized'` when `hotness >= optimizeThreshold` (`optimizedCompiles += 1`, locking `speculatedNumeric = event.isNumericType`).
- Return `{ finalTier, icState, uniqueShapeCount, totalCalls, baselineCompiles, optimizedCompiles, deoptCount, totalCostNs }`.
