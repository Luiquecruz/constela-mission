1. Write a shared growth simulation helper accepting `targetSize`, `initialCapacity`, and `growthFactor` after validating bounds and sparse arrays.
2. Inside the helper, track `size`, `capacity`, `resizeCount`, and `totalCopiedElements` across `targetSize` appends, clamping `nextCapacity` to at least `capacity + 1`.
3. Map `compareGrowthPolicies` over every policy in `policies`, and implement `planPreallocatedGrowth` by delegating to the same helper with `preallocatedCapacity`.
