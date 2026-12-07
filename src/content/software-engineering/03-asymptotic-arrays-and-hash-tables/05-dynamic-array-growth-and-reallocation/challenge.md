Implement two functions comparing dynamic array growth policies and preallocation in TypeScript:

1. `compareGrowthPolicies(targetSize: number, initialCapacity = 1, policies: number[] = [1.5, 2]): GrowthPolicyMetrics[]`
   - For each finite `growthFactor > 1` in `policies`, simulates appending `targetSize` elements starting from `size = 0` and `capacity = initialCapacity`.
   - Whenever `size === capacity`, grows `capacity = Math.max(capacity + 1, Math.floor(capacity * growthFactor))`, increments `resizeCount`, and adds `size` to `totalCopiedElements`.
   - Returns `{ growthFactor, finalCapacity, totalCopiedElements, resizeCount, wastedSlots, wastedRatio }` per policy in input order, where `wastedSlots = finalCapacity - targetSize` and `wastedRatio = finalCapacity === 0 ? 0 : wastedSlots / finalCapacity`.
   - Rejects invalid `targetSize` (`0..1_000_000`), `initialCapacity` (`1..1_000_000`), empty/non-array/sparse `policies`, or any factor not finite and `> 1`.

2. `planPreallocatedGrowth(targetSize: number, preallocatedCapacity: number, growthFactor = 2): PreallocationPlan`
   - Reuses the same growth simulation starting at `preallocatedCapacity` and returns `{ resizeCount, totalCopiedElements, finalCapacity }`.
   - Rejects invalid sizes, non-positive `preallocatedCapacity`, or invalid `growthFactor`.
