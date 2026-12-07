#nullable enable

public record MatrixSpec(int Rows, int Cols, int ElementBytes);
public record CacheProfileConfig(int CacheSizeBytes, int LineSizeBytes, int Ways, double L1HitNs, double RamLatencyNs);
public record TraversalMetrics(int Accesses, int Hits, int Misses, double HitRate, double TotalLatencyNs, double AmatNs);
public record MatrixProfileReport(TraversalMetrics RowMajor, TraversalMetrics ColMajor, double SpeedupRatio);

public static class MatrixProfiler
{
    private static bool IsPowerOfTwo(int value) => value >= 1 && (value & (value - 1)) == 0;

    private static TraversalMetrics Simulate(
        IReadOnlyList<long> addresses,
        int setCount,
        CacheProfileConfig cache)
    {
        var sets = new Dictionary<int, List<long>>();
        int hits = 0;
        int misses = 0;

        foreach (long addr in addresses)
        {
            long lineIndex = addr / cache.LineSizeBytes;
            int setIndex = (int)(lineIndex % setCount);
            long tag = lineIndex / setCount;
            if (!sets.TryGetValue(setIndex, out List<long>? bucket))
            {
                bucket = new List<long>();
                sets[setIndex] = bucket;
            }
            int found = bucket.IndexOf(tag);
            if (found >= 0)
            {
                hits++;
                bucket.RemoveAt(found);
                bucket.Add(tag);
            }
            else
            {
                misses++;
                if (bucket.Count == cache.Ways)
                {
                    bucket.RemoveAt(0);
                }
                bucket.Add(tag);
            }
        }

        int accesses = addresses.Count;
        double totalLatencyNs = accesses * cache.L1HitNs + misses * cache.RamLatencyNs;
        return new TraversalMetrics(
            accesses,
            hits,
            misses,
            (double)hits / accesses,
            totalLatencyNs,
            totalLatencyNs / accesses);
    }

    public static MatrixProfileReport Profile(MatrixSpec matrix, CacheProfileConfig cache)
    {
        ArgumentNullException.ThrowIfNull(matrix);
        ArgumentNullException.ThrowIfNull(cache);

        if (matrix.Rows < 1 || matrix.Cols < 1 || matrix.ElementBytes < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(matrix), "Rows, Cols, and ElementBytes must be positive.");
        }
        long elements = (long)matrix.Rows * matrix.Cols;
        if (elements > 100_000)
        {
            throw new ArgumentOutOfRangeException(nameof(matrix), "Matrix elements must not exceed 100,000.");
        }
        _ = checked(elements * matrix.ElementBytes);

        if (!IsPowerOfTwo(cache.CacheSizeBytes) || !IsPowerOfTwo(cache.LineSizeBytes) || !IsPowerOfTwo(cache.Ways))
        {
            throw new ArgumentOutOfRangeException(nameof(cache), "CacheSizeBytes, LineSizeBytes, and Ways must be positive powers of two.");
        }
        long setBytes = (long)cache.LineSizeBytes * cache.Ways;
        if (cache.CacheSizeBytes < setBytes)
        {
            throw new ArgumentOutOfRangeException(nameof(cache), "CacheSizeBytes must be at least LineSizeBytes * Ways.");
        }
        if (!double.IsFinite(cache.L1HitNs) || cache.L1HitNs < 0.0 || !double.IsFinite(cache.RamLatencyNs) || cache.RamLatencyNs < 0.0)
        {
            throw new ArgumentOutOfRangeException(nameof(cache), "Latencies must be finite and non-negative.");
        }

        int setCount = (int)(cache.CacheSizeBytes / setBytes);
        var rowAddresses = new List<long>((int)elements);
        for (int r = 0; r < matrix.Rows; r++)
        {
            for (int c = 0; c < matrix.Cols; c++)
            {
                rowAddresses.Add(((long)r * matrix.Cols + c) * matrix.ElementBytes);
            }
        }
        var colAddresses = new List<long>((int)elements);
        for (int c = 0; c < matrix.Cols; c++)
        {
            for (int r = 0; r < matrix.Rows; r++)
            {
                colAddresses.Add(((long)r * matrix.Cols + c) * matrix.ElementBytes);
            }
        }

        TraversalMetrics rowMajor = Simulate(rowAddresses, setCount, cache);
        TraversalMetrics colMajor = Simulate(colAddresses, setCount, cache);
        double speedupRatio = rowMajor.TotalLatencyNs == 0.0 ? 1.0 : colMajor.TotalLatencyNs / rowMajor.TotalLatencyNs;

        return new MatrixProfileReport(rowMajor, colMajor, speedupRatio);
    }
}
