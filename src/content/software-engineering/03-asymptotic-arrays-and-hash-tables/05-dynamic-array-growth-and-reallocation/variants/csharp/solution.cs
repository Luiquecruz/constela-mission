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
    private const int MaxLimit = 1_000_000;
    private static readonly double[] DefaultPolicies = { 1.5, 2.0 };

    private static GrowthPolicyMetrics SimulateSinglePolicy(
        int targetSize,
        int initialCapacity,
        double growthFactor)
    {
        if (targetSize < 0 || targetSize > MaxLimit)
        {
            throw new ArgumentOutOfRangeException(nameof(targetSize), "Target size must be between 0 and 1,000,000.");
        }
        if (initialCapacity < 1 || initialCapacity > MaxLimit)
        {
            throw new ArgumentOutOfRangeException(nameof(initialCapacity), "Initial capacity must be between 1 and 1,000,000.");
        }
        if (!double.IsFinite(growthFactor) || growthFactor <= 1.0)
        {
            throw new ArgumentOutOfRangeException(nameof(growthFactor), "Growth factor must be finite and greater than 1.");
        }

        long size = 0;
        long capacity = initialCapacity;
        long totalCopied = 0;
        int resizeCount = 0;

        for (int i = 0; i < targetSize; i++)
        {
            if (size == capacity)
            {
                double rawNext = Math.Floor(capacity * growthFactor);
                capacity = rawNext >= capacity + 1.0 ? (long)rawNext : capacity + 1L;
                totalCopied += size;
                resizeCount++;
            }
            size++;
        }

        long wastedSlots = capacity - targetSize;
        double wastedRatio = capacity == 0 ? 0.0 : (double)wastedSlots / capacity;
        return new GrowthPolicyMetrics(growthFactor, capacity, totalCopied, resizeCount, wastedSlots, wastedRatio);
    }

    public static IReadOnlyList<GrowthPolicyMetrics> CompareGrowthPolicies(
        int targetSize,
        int initialCapacity = 1,
        IReadOnlyList<double>? policies = null)
    {
        IReadOnlyList<double> active = policies ?? DefaultPolicies;
        if (active.Count == 0)
        {
            throw new ArgumentException("Policies must not be empty.", nameof(policies));
        }

        var results = new List<GrowthPolicyMetrics>(active.Count);
        foreach (double factor in active)
        {
            results.Add(SimulateSinglePolicy(targetSize, initialCapacity, factor));
        }
        return results;
    }

    public static PreallocationPlan PlanPreallocatedGrowth(
        int targetSize,
        int preallocatedCapacity,
        double growthFactor = 2.0)
    {
        var result = SimulateSinglePolicy(targetSize, preallocatedCapacity, growthFactor);
        return new PreallocationPlan(result.ResizeCount, result.TotalCopiedElements, result.FinalCapacity);
    }
}
