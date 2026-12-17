1. Write a shared simulation method taking `targetSize`, `initialCapacity`, and `growthFactor` with full validation.
2. Clamp grown capacity to at least `capacity + 1` and accumulate `totalCopiedElements` and `resizeCount`.
3. Project `CompareGrowthPolicies` over all entries in `policies` (defaulting `null` to `[1.5, 2.0]`) and delegate `PlanPreallocatedGrowth` to the same simulation helper.
