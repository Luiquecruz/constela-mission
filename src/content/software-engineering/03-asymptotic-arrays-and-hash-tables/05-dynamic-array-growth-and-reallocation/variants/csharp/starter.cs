#nullable enable

public record GrowthPolicyMetrics(
    double GrowthFactor,
    long FinalCapacity,
    long TotalCopiedElements,
    int ResizeCount,
    long WastedSlots,
    double WastedRatio
);

public record PreallocationPlan(
    int ResizeCount,
    long TotalCopiedElements,
    long FinalCapacity
);

public static class DynamicArrayGrowth
{
    public static IReadOnlyList<GrowthPolicyMetrics> CompareGrowthPolicies(
        int targetSize,
        int initialCapacity = 1,
        IReadOnlyList<double>? policies = null)
    {
        // TODO: validate inputs, simulate each growth factor cleanly, and return metrics per policy
        return Array.Empty<GrowthPolicyMetrics>();
    }

    public static PreallocationPlan PlanPreallocatedGrowth(
        int targetSize,
        int preallocatedCapacity,
        double growthFactor = 2.0)
    {
        // TODO: simulate growth starting at preallocatedCapacity
        return new PreallocationPlan(0, 0L, 0L);
    }
}
