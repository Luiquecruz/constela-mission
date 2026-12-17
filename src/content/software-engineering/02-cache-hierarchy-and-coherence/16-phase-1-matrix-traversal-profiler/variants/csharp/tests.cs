using Dojo;

public static class MatrixProfilerTests
{
    [Test("achieves high spatial hit rate on row-major matrix traversal")]
    public static void AchievesHighRowMajorHitRate()
    {
        var report = MatrixProfiler.Profile(
            new MatrixSpec(4, 16, 8),
            new CacheProfileConfig(512, 64, 2, 1.0, 100.0));
        Assert.Equal(64, report.RowMajor.Accesses);
        Assert.Equal(8, report.RowMajor.Misses);
        Assert.Equal(56, report.RowMajor.Hits);
        Assert.Equal(0.875, report.RowMajor.HitRate, 1e-9);
    }

    [Test("suffers elevated cache misses on column-major strided traversal")]
    public static void SuffersColumnMajorMisses()
    {
        var report = MatrixProfiler.Profile(
            new MatrixSpec(4, 16, 8),
            new CacheProfileConfig(256, 64, 1, 1.0, 100.0));
        Assert.Equal(8, report.RowMajor.Misses);
        Assert.Equal(64, report.ColMajor.Misses);
        Assert.Equal(0, report.ColMajor.Hits);
    }

    // beginner mistake: computing row-major addresses with r * rows + c instead of r * cols + c on rectangular matrices
    [Test("computes row-major byte offsets using column count instead of row count")]
    public static void ComputesRowMajorUsingColumns()
    {
        var report = MatrixProfiler.Profile(
            new MatrixSpec(2, 16, 8),
            new CacheProfileConfig(128, 64, 1, 1.0, 100.0));
        Assert.Equal(4, report.RowMajor.Misses);
        Assert.Equal(28, report.RowMajor.Hits);
        Assert.Equal(32, report.ColMajor.Misses);
        Assert.Equal(0, report.ColMajor.Hits);
    }

    [Test("calculates latency totals and speedup ratio consistently with access time")]
    public static void CalculatesLatencyAndSpeedup()
    {
        var report = MatrixProfiler.Profile(
            new MatrixSpec(2, 16, 8),
            new CacheProfileConfig(128, 64, 1, 1.0, 100.0));
        Assert.Equal(432.0, report.RowMajor.TotalLatencyNs, 1e-9);
        Assert.Equal(13.5, report.RowMajor.AmatNs, 1e-9);
        Assert.Equal(3232.0, report.ColMajor.TotalLatencyNs, 1e-9);
        Assert.Equal(101.0, report.ColMajor.AmatNs, 1e-9);
        Assert.Equal(3232.0 / 432.0, report.SpeedupRatio, 1e-9);
    }

    [Test("rejects invalid matrix dimensions and cache geometry")]
    public static void RejectsInvalidInputs()
    {
        var validCache = new CacheProfileConfig(512, 64, 2, 1.0, 100.0);
        Assert.Throws<ArgumentOutOfRangeException>(() => MatrixProfiler.Profile(new MatrixSpec(0, 8, 8), validCache));
        Assert.Throws<ArgumentOutOfRangeException>(() => MatrixProfiler.Profile(new MatrixSpec(500, 300, 4), validCache));
        Assert.Throws<ArgumentOutOfRangeException>(() => MatrixProfiler.Profile(
            new MatrixSpec(4, 4, 8),
            new CacheProfileConfig(384, 64, 2, 1.0, 100.0)));
        Assert.Throws<ArgumentOutOfRangeException>(() => MatrixProfiler.Profile(
            new MatrixSpec(4, 4, 8),
            new CacheProfileConfig(512, 64, 2, -1.0, 100.0)));
    }
}
