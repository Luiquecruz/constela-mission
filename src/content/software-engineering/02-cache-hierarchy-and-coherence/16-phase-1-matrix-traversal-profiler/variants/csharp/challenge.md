Implement `MatrixSpec`, `CacheProfileConfig`, `TraversalMetrics`, `MatrixProfileReport`, and `MatrixProfiler` in C#:

```csharp
public record MatrixSpec(int Rows, int Cols, int ElementBytes);
public record CacheProfileConfig(int CacheSizeBytes, int LineSizeBytes, int Ways, double L1HitNs, double RamLatencyNs);
public record TraversalMetrics(int Accesses, int Hits, int Misses, double HitRate, double TotalLatencyNs, double AmatNs);
public record MatrixProfileReport(TraversalMetrics RowMajor, TraversalMetrics ColMajor, double SpeedupRatio);

public static class MatrixProfiler
{
    public static MatrixProfileReport Profile(MatrixSpec matrix, CacheProfileConfig cache)
}
```

- Validates non-null `matrix`/`cache`, `Rows >= 1`, `Cols >= 1`, `ElementBytes >= 1` with `(long)Rows * Cols <= 100_000`, positive power-of-two `CacheSizeBytes`/`LineSizeBytes`/`Ways` with `CacheSizeBytes >= (long)LineSizeBytes * Ways`, and finite non-negative `L1HitNs`/`RamLatencyNs`.
- Uses `long address = ((long)r * matrix.Cols + c) * matrix.ElementBytes` on separate cold LRU set-associative caches for row-major (`r` outer) and column-major (`c` outer) traversals.
