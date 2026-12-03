#nullable enable

public record TraversalConfig(
    int ItemCount,
    int ArrayElementBytes,
    IReadOnlyList<long> LinkedNodeAddresses,
    int LineSizeBytes,
    double L1HitNs,
    double RamLatencyNs
);

public record LocalityMetrics(
    int Accesses,
    int LineTransfers,
    int CoalescedHits,
    double TotalLatencyNs,
    double AmatNs
);

public record LocalityComparison(
    LocalityMetrics ArrayResult,
    LocalityMetrics LinkedListResult,
    double SpeedupRatio
);

public static class TraversalLocalitySimulator
{
    private const int MaxItems = 100_000;

    private static LocalityMetrics MeasureStream(
        int accesses,
        Func<int, long> addressAt,
        int lineSizeBytes,
        double l1HitNs,
        double ramLatencyNs)
    {
        int lineTransfers = 0;
        int coalescedHits = 0;
        long? prevLine = null;

        for (int i = 0; i < accesses; i++)
        {
            long line = addressAt(i) / lineSizeBytes;
            if (prevLine is null || line != prevLine.Value)
            {
                lineTransfers++;
                prevLine = line;
            }
            else
            {
                coalescedHits++;
            }
        }

        double totalLatencyNs = accesses * l1HitNs + lineTransfers * ramLatencyNs;
        double amatNs = accesses == 0 ? 0.0 : totalLatencyNs / accesses;
        return new LocalityMetrics(accesses, lineTransfers, coalescedHits, totalLatencyNs, amatNs);
    }

    public static LocalityComparison CompareTraversalLocality(TraversalConfig config)
    {
        ArgumentNullException.ThrowIfNull(config);
        if (config.ItemCount < 0 || config.ItemCount > MaxItems)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "ItemCount must be between 0 and 100,000.");
        }
        if (config.ArrayElementBytes < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "ArrayElementBytes must be positive.");
        }
        if (config.LineSizeBytes < 1 || (config.LineSizeBytes & (config.LineSizeBytes - 1)) != 0)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "LineSizeBytes must be a positive power of two.");
        }
        if (!double.IsFinite(config.L1HitNs) || config.L1HitNs <= 0.0)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "L1HitNs must be positive and finite.");
        }
        if (!double.IsFinite(config.RamLatencyNs) || config.RamLatencyNs < 0.0)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "RamLatencyNs must be non-negative and finite.");
        }
        ArgumentNullException.ThrowIfNull(config.LinkedNodeAddresses);
        if (config.LinkedNodeAddresses.Count != config.ItemCount)
        {
            throw new ArgumentException("LinkedNodeAddresses length must match ItemCount.", nameof(config));
        }
        foreach (long addr in config.LinkedNodeAddresses)
        {
            if (addr < 0)
            {
                throw new ArgumentOutOfRangeException(nameof(config), "Node addresses must be non-negative.");
            }
        }

        var arrayResult = MeasureStream(
            config.ItemCount,
            i => (long)i * config.ArrayElementBytes,
            config.LineSizeBytes,
            config.L1HitNs,
            config.RamLatencyNs);

        var linkedResult = MeasureStream(
            config.ItemCount,
            i => config.LinkedNodeAddresses[i],
            config.LineSizeBytes,
            config.L1HitNs,
            config.RamLatencyNs);

        double speedupRatio = arrayResult.TotalLatencyNs == 0.0
            ? 1.0
            : linkedResult.TotalLatencyNs / arrayResult.TotalLatencyNs;

        return new LocalityComparison(arrayResult, linkedResult, speedupRatio);
    }
}
