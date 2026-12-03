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
    private const int MaxInitialCapacity = 100_000;

    public static RehashSummary SimulateRehashing(IReadOnlyList<string> keys, RehashConfig config)
    {
        ArgumentNullException.ThrowIfNull(keys);
        ArgumentNullException.ThrowIfNull(config);
        if (config.InitialCapacity < 1 || config.InitialCapacity > MaxInitialCapacity)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "InitialCapacity must be between 1 and 100,000.");
        }
        if (!double.IsFinite(config.MaxLoadFactor) || config.MaxLoadFactor <= 0.0 || config.MaxLoadFactor > 1.0)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "MaxLoadFactor must be in (0, 1].");
        }
        if (!double.IsFinite(config.GrowthFactor) || config.GrowthFactor <= 1.0)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "GrowthFactor must be finite and greater than 1.");
        }

        var seen = new HashSet<string>();
        long capacity = config.InitialCapacity;
        int rehashCount = 0;
        long totalRehashed = 0;
        int maxSingle = 0;

        foreach (string key in keys)
        {
            ArgumentNullException.ThrowIfNull(key);
            if (seen.Contains(key))
            {
                continue;
            }

            int sizeBefore = seen.Count;
            while ((double)(sizeBefore + 1) / capacity > config.MaxLoadFactor)
            {
                double rawNext = Math.Floor(capacity * config.GrowthFactor);
                capacity = rawNext >= capacity + 1.0 ? (long)rawNext : capacity + 1L;
                rehashCount++;
                totalRehashed += sizeBefore;
                if (sizeBefore > maxSingle)
                {
                    maxSingle = sizeBefore;
                }
            }
            seen.Add(key);
        }

        return new RehashSummary(
            seen.Count,
            capacity,
            (double)seen.Count / capacity,
            rehashCount,
            totalRehashed,
            maxSingle);
    }

    public static ExpectedProbeEstimates EstimateExpectedProbes(double loadFactor)
    {
        if (!double.IsFinite(loadFactor) || loadFactor < 0.0 || loadFactor >= 1.0)
        {
            throw new ArgumentOutOfRangeException(nameof(loadFactor), "Load factor must be in [0, 1).");
        }
        double gap = 1.0 - loadFactor;
        return new ExpectedProbeEstimates(
            1.0 + loadFactor / 2.0,
            0.5 * (1.0 + 1.0 / gap),
            0.5 * (1.0 + 1.0 / (gap * gap)));
    }
}
