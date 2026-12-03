Implement `DynamicArrayGrowth` and its result records comparing geometric growth policies and upfront preallocation in C#:

1. `GrowthPolicyMetrics(double GrowthFactor, long FinalCapacity, long TotalCopiedElements, int ResizeCount, long WastedSlots, double WastedRatio)` and `DynamicArrayGrowth.CompareGrowthPolicies(int targetSize, int initialCapacity = 1, IReadOnlyList<double>? policies = null)`
   - Defaults `policies` to `new[] { 1.5, 2.0 }` when `null`.
   - For each finite `growthFactor > 1.0`, simulates appending `targetSize` items starting from `size = 0` and `capacity = initialCapacity`.
   - On overflow (`size == capacity`), computes `capacity = Math.Max(capacity + 1, (long)Math.Floor(capacity * growthFactor))`, increments `resizeCount`, and adds `size` to `totalCopiedElements`.
   - Rejects out-of-range sizes/capacities (`0..1_000_000` and `1..1_000_000`), empty `policies`, or factors `<= 1.0`.

2. `PreallocationPlan(int ResizeCount, long TotalCopiedElements, long FinalCapacity)` and `DynamicArrayGrowth.PlanPreallocatedGrowth(int targetSize, int preallocatedCapacity, double growthFactor = 2.0)`
   - Simulates growth starting from `preallocatedCapacity`.
