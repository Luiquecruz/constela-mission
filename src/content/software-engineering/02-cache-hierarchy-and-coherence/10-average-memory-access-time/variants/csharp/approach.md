1. Validate non-empty `levels`, non-negative finite `ramLatencyNs`, and each level's `Name`, `HitTimeNs`, and `MissRate` in `[0, 1]`.
2. Track `double reach = 1.0` across `levels`, adding `new LatencyContribution(level.Name, reach * level.HitTimeNs)` and multiplying `reach` by `level.MissRate`.
3. Append `"RAM"` with `reach * ramLatencyNs` and return `new AmatReport(total, breakdown)`.
