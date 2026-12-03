using Dojo;

public static class MemoryLayoutSimulatorTests
{
    [Test("quantifies cache line reduction and speedup of structure of arrays")]
    public static void QuantifiesSoaReductionAndSpeedup()
    {
        var result = MemoryLayoutSimulator.CompareAosVsSoa(
            new LayoutConfig(16, 8, 56, 64, 1.0, 100.0));

        Assert.Equal(16, result.Aos.LineTransfers);
        Assert.Equal(0, result.Aos.CoalescedHits);
        Assert.Equal(1024L, result.Aos.BytesTransferred);
        Assert.Equal(128L, result.Aos.UsefulBytes);
        Assert.Equal(0.125, result.Aos.CacheUtilization, 1e-9);
        Assert.Equal(1616.0, result.Aos.TotalLatencyNs, 1e-9);

        Assert.Equal(2, result.Soa.LineTransfers);
        Assert.Equal(14, result.Soa.CoalescedHits);
        Assert.Equal(128L, result.Soa.BytesTransferred);
        Assert.Equal(128L, result.Soa.UsefulBytes);
        Assert.Equal(1.0, result.Soa.CacheUtilization, 1e-9);
        Assert.Equal(216.0, result.Soa.TotalLatencyNs, 1e-9);

        Assert.Equal(8.0, result.LineReductionRatio, 1e-9);
        Assert.Equal(1616.0 / 216.0, result.LatencySpeedupRatio, 1e-9);
    }

    // beginner mistake: computing transferred bytes as useful bytes instead of line transfers times line size
    [Test("measures partial cache line utilization accurately on small batches")]
    public static void MeasuresPartialLineUtilization()
    {
        var result = MemoryLayoutSimulator.CompareAosVsSoa(
            new LayoutConfig(2, 8, 24, 64, 1.0, 100.0));

        Assert.Equal(64L, result.Aos.BytesTransferred);
        Assert.Equal(16L, result.Aos.UsefulBytes);
        Assert.Equal(0.25, result.Aos.CacheUtilization, 1e-9);
        Assert.Equal(64L, result.Soa.BytesTransferred);
        Assert.Equal(0.25, result.Soa.CacheUtilization, 1e-9);
    }

    [Test("handles zero records cleanly without dividing by zero")]
    public static void HandlesZeroRecords()
    {
        var result = MemoryLayoutSimulator.CompareAosVsSoa(
            new LayoutConfig(0, 8, 56, 64, 1.0, 100.0));

        Assert.Equal(0.0, result.Aos.CacheUtilization, 1e-9);
        Assert.Equal(0.0, result.Aos.AmatNs, 1e-9);
        Assert.Equal(1.0, result.LineReductionRatio, 1e-9);
        Assert.Equal(1.0, result.LatencySpeedupRatio, 1e-9);
    }

    [Test("rejects invalid record counts, field sizes, and non power of two lines")]
    public static void RejectsInvalidConfigs()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            MemoryLayoutSimulator.CompareAosVsSoa(new LayoutConfig(-1, 8, 8, 64, 1.0, 100.0)));
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            MemoryLayoutSimulator.CompareAosVsSoa(new LayoutConfig(4, 128, 8, 64, 1.0, 100.0)));
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            MemoryLayoutSimulator.CompareAosVsSoa(new LayoutConfig(4, 8, 8, 48, 1.0, 100.0)));
    }
}
