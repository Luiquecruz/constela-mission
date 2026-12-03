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
    public static LocalityComparison CompareTraversalLocality(TraversalConfig config)
    {
        // TODO: validate inputs, simulate streaming line transfers for both layouts, and compute AMAT & speedup
        var empty = new LocalityMetrics(0, 0, 0, 0.0, 0.0);
        return new LocalityComparison(empty, empty, 0.0);
    }
}
