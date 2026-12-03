#nullable enable

public record RehashConfig(int InitialCapacity, double MaxLoadFactor, double GrowthFactor = 2.0);

public record RehashSummary(
    int UniqueKeys,
    long FinalCapacity,
    double FinalLoadFactor,
    int RehashCount,
    long TotalRehashedEntries,
    int MaxSingleRehashEntries
);

public record ExpectedProbeEstimates(
    double ChainingAvg,
    double LinearProbingHitAvg,
    double LinearProbingMissAvg
);

public static class LoadFactorAnalysis
{
    public static RehashSummary SimulateRehashing(IReadOnlyList<string> keys, RehashConfig config)
    {
        // TODO: validate inputs, deduplicate keys, simulate rehash thresholds, and return metrics
        return new RehashSummary(0, 0L, 0.0, 0, 0L, 0);
    }

    public static ExpectedProbeEstimates EstimateExpectedProbes(double loadFactor)
    {
        // TODO: compute chaining, hit, and miss probe expectations for 0 <= loadFactor < 1
        return new ExpectedProbeEstimates(0.0, 0.0, 0.0);
    }
}
