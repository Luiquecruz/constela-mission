#nullable enable

public record LayoutConfig(
    int RecordCount,
    int HotFieldBytes,
    int ColdFieldsBytes,
    int LineSizeBytes,
    double L1HitNs,
    double RamLatencyNs
);

public record LayoutMetrics(
    int Accesses,
    int LineTransfers,
    int CoalescedHits,
    long BytesTransferred,
    long UsefulBytes,
    double CacheUtilization,
    double TotalLatencyNs,
    double AmatNs
);

public record LayoutComparison(
    LayoutMetrics Aos,
    LayoutMetrics Soa,
    double LineReductionRatio,
    double LatencySpeedupRatio
);

public static class MemoryLayoutSimulator
{
    public static LayoutComparison CompareAosVsSoa(LayoutConfig config)
    {
        // TODO: validate inputs, simulate AoS vs SoA cache utilization and AMAT
        var empty = new LayoutMetrics(0, 0, 0, 0L, 0L, 0.0, 0.0, 0.0);
        return new LayoutComparison(empty, empty, 1.0, 1.0);
    }
}
