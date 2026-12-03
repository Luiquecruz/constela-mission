using Dojo;

public static class CacheLineMathTests
{
    [Test("maps byte addresses to cache line indices")]
    public static void MapsByteAddresses()
    {
        Assert.Equal(0L, CacheLineMath.CacheLineIndex(0));
        Assert.Equal(0L, CacheLineMath.CacheLineIndex(63));
        Assert.Equal(1L, CacheLineMath.CacheLineIndex(64));
        Assert.Equal(3L, CacheLineMath.CacheLineIndex(192));
        Assert.Equal(2L, CacheLineMath.CacheLineIndex(256, 128));
    }

    [Test("coalesces sequential accesses within the same cache line")]
    public static void CoalescesSequentialAccesses()
    {
        var summary = CacheLineMath.CountLineTransfers(new long[] { 0, 4, 8, 60, 64, 68 });
        Assert.Equal(new TransferSummary(6, 2, 4), summary);
        Assert.Equal(new TransferSummary(0, 0, 0), CacheLineMath.CountLineTransfers(Array.Empty<long>()));
    }

    [Test("counts a new line transfer on strided jumps across boundaries")]
    public static void CountsStridedJumps()
    {
        var summary = CacheLineMath.CountLineTransfers(new long[] { 0, 64, 128, 0 });
        Assert.Equal(new TransferSummary(4, 4, 0), summary);
    }

    // beginner mistake: checking only start alignment instead of testing whether start + length - 1 crosses a boundary
    [Test("detects when an unaligned object straddles two cache lines")]
    public static void DetectsUnalignedStraddle()
    {
        Assert.Equal(2L, CacheLineMath.MeasureSpanLines(60, 8));
        Assert.Equal(1L, CacheLineMath.MeasureSpanLines(48, 16));
        Assert.Equal(0L, CacheLineMath.MeasureSpanLines(64, 0));
    }

    [Test("rejects invalid line sizes and negative addresses")]
    public static void RejectsInvalidInputs()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => CacheLineMath.CacheLineIndex(-1));
        Assert.Throws<ArgumentOutOfRangeException>(() => CacheLineMath.CacheLineIndex(64, 48));
        Assert.Throws<ArgumentOutOfRangeException>(() => CacheLineMath.MeasureSpanLines(10, -4));
    }
}
