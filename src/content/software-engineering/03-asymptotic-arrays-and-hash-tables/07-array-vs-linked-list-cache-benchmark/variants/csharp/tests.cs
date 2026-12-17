using Dojo;

public static class TraversalLocalitySimulatorTests
{
    // beginner mistake: adding L1 hit latency only on coalesced hits instead of charging every memory access
    [Test("charges hit latency on every access and quantifies contiguous speedup")]
    public static void ChargesHitLatencyOnEveryAccess()
    {
        var linked = Enumerable.Range(0, 16).Select(i => (long)i * 128).ToArray();
        var result = TraversalLocalitySimulator.CompareTraversalLocality(
            new TraversalConfig(16, 4, linked, 64, 1.0, 100.0));

        Assert.Equal(1, result.ArrayResult.LineTransfers);
        Assert.Equal(15, result.ArrayResult.CoalescedHits);
        Assert.Equal(116.0, result.ArrayResult.TotalLatencyNs, 1e-9);
        Assert.Equal(7.25, result.ArrayResult.AmatNs, 1e-9);

        Assert.Equal(16, result.LinkedListResult.LineTransfers);
        Assert.Equal(0, result.LinkedListResult.CoalescedHits);
        Assert.Equal(1616.0, result.LinkedListResult.TotalLatencyNs, 1e-9);
        Assert.Equal(101.0, result.LinkedListResult.AmatNs, 1e-9);

        Assert.Equal(1616.0 / 116.0, result.SpeedupRatio, 1e-9);
    }

    [Test("counts partial coalescing when multi line contiguous scans cross boundaries")]
    public static void CountsPartialCoalescingAcrossBoundaries()
    {
        var linked = new long[] { 0, 64, 128, 192, 0, 64, 128, 192 };
        var result = TraversalLocalitySimulator.CompareTraversalLocality(
            new TraversalConfig(8, 16, linked, 64, 2.0, 80.0));

        Assert.Equal(2, result.ArrayResult.LineTransfers);
        Assert.Equal(6, result.ArrayResult.CoalescedHits);
        Assert.Equal(8, result.LinkedListResult.LineTransfers);
        Assert.Equal((8 * 2.0 + 8 * 80.0) / (8 * 2.0 + 2 * 80.0), result.SpeedupRatio, 1e-9);
    }

    [Test("handles empty traversal traces without zero division")]
    public static void HandlesEmptyTraces()
    {
        var result = TraversalLocalitySimulator.CompareTraversalLocality(
            new TraversalConfig(0, 4, Array.Empty<long>(), 64, 1.0, 100.0));

        Assert.Equal(0.0, result.ArrayResult.AmatNs, 1e-9);
        Assert.Equal(0.0, result.LinkedListResult.AmatNs, 1e-9);
        Assert.Equal(1.0, result.SpeedupRatio, 1e-9);
    }

    [Test("rejects mismatched counts, negative addresses, and invalid line sizes")]
    public static void RejectsInvalidConfigs()
    {
        Assert.Throws<ArgumentException>(() => TraversalLocalitySimulator.CompareTraversalLocality(
            new TraversalConfig(2, 4, new long[] { 0 }, 64, 1.0, 100.0)));
        Assert.Throws<ArgumentOutOfRangeException>(() => TraversalLocalitySimulator.CompareTraversalLocality(
            new TraversalConfig(1, 4, new long[] { -8 }, 64, 1.0, 100.0)));
        Assert.Throws<ArgumentOutOfRangeException>(() => TraversalLocalitySimulator.CompareTraversalLocality(
            new TraversalConfig(1, 4, new long[] { 0 }, 48, 1.0, 100.0)));
    }
}
