#nullable enable

public record MatrixSpec(int Rows, int Cols, int ElementBytes);
public record CacheProfileConfig(int CacheSizeBytes, int LineSizeBytes, int Ways, double L1HitNs, double RamLatencyNs);
public record TraversalMetrics(int Accesses, int Hits, int Misses, double HitRate, double TotalLatencyNs, double AmatNs);
public record MatrixProfileReport(TraversalMetrics RowMajor, TraversalMetrics ColMajor, double SpeedupRatio);

public static class MatrixProfiler
{
    public static MatrixProfileReport Profile(MatrixSpec matrix, CacheProfileConfig cache)
    {
        // TODO: validate inputs, simulate row-major vs col-major LRU traversals, and return metrics
        var empty = new TraversalMetrics(0, 0, 0, 0.0, 0.0, 0.0);
        return new MatrixProfileReport(empty, empty, 1.0);
    }
}
