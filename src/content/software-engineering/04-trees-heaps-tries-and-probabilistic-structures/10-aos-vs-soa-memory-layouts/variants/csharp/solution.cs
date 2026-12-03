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
    private const int MaxRecords = 100_000;

    private static LayoutMetrics SimulateLayout(
        int recordCount,
        int hotFieldBytes,
        long stride,
        int lineSizeBytes,
        double l1HitNs,
        double ramLatencyNs)
    {
        int lineTransfers = 0;
        int coalescedHits = 0;
        long? prevLine = null;

        for (int i = 0; i < recordCount; i++)
        {
            long line = (i * stride) / lineSizeBytes;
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

        long bytesTransferred = (long)lineTransfers * lineSizeBytes;
        long usefulBytes = (long)recordCount * hotFieldBytes;
        double cacheUtilization = bytesTransferred == 0 ? 0.0 : (double)usefulBytes / bytesTransferred;
        double totalLatencyNs = recordCount * l1HitNs + lineTransfers * ramLatencyNs;
        double amatNs = recordCount == 0 ? 0.0 : totalLatencyNs / recordCount;

        return new LayoutMetrics(
            recordCount,
            lineTransfers,
            coalescedHits,
            bytesTransferred,
            usefulBytes,
            cacheUtilization,
            totalLatencyNs,
            amatNs);
    }

    public static LayoutComparison CompareAosVsSoa(LayoutConfig config)
    {
        ArgumentNullException.ThrowIfNull(config);
        if (config.LineSizeBytes < 1 || (config.LineSizeBytes & (config.LineSizeBytes - 1)) != 0)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "LineSizeBytes must be a positive power of two.");
        }
        if (config.RecordCount < 0 || config.RecordCount > MaxRecords)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "RecordCount must be between 0 and 100,000.");
        }
        if (config.HotFieldBytes < 1 || config.HotFieldBytes > config.LineSizeBytes)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "HotFieldBytes must be between 1 and LineSizeBytes.");
        }
        if (config.ColdFieldsBytes < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "ColdFieldsBytes must be non-negative.");
        }
        if (!double.IsFinite(config.L1HitNs) || config.L1HitNs <= 0.0)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "L1HitNs must be positive and finite.");
        }
        if (!double.IsFinite(config.RamLatencyNs) || config.RamLatencyNs < 0.0)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "RamLatencyNs must be non-negative and finite.");
        }

        long aosStride = (long)config.HotFieldBytes + config.ColdFieldsBytes;
        var aos = SimulateLayout(config.RecordCount, config.HotFieldBytes, aosStride, config.LineSizeBytes, config.L1HitNs, config.RamLatencyNs);
        var soa = SimulateLayout(config.RecordCount, config.HotFieldBytes, config.HotFieldBytes, config.LineSizeBytes, config.L1HitNs, config.RamLatencyNs);

        double lineRatio = soa.LineTransfers == 0 ? 1.0 : (double)aos.LineTransfers / soa.LineTransfers;
        double speedRatio = soa.TotalLatencyNs == 0.0 ? 1.0 : aos.TotalLatencyNs / soa.TotalLatencyNs;
        return new LayoutComparison(aos, soa, lineRatio, speedRatio);
    }
}
