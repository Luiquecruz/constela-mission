using Dojo;

public static class CacheReplacementTests
{
    [Test("records cold misses until the set fills without evictions")]
    public static void RecordsColdMisses()
    {
        var filled = CacheReplacement.Simulate(new[] { 1, 2, 3 }, 4, "lru");
        Assert.Equal(0, filled.Hits);
        Assert.Equal(3, filled.Misses);
        Assert.Equal(0, filled.Evictions);
        Assert.SequenceEqual(new[] { 1, 2, 3 }, filled.ResidentTags);

        var empty = CacheReplacement.Simulate(Array.Empty<int>(), 2, "fifo");
        Assert.Equal(0, empty.Misses);
        Assert.SequenceEqual(Array.Empty<int>(), empty.ResidentTags);
    }

    [Test("evicts the oldest inserted line under first-in first-out")]
    public static void EvictsOldestUnderFifo()
    {
        var result = CacheReplacement.Simulate(new[] { 1, 2, 3 }, 2, "fifo");
        Assert.Equal(0, result.Hits);
        Assert.Equal(3, result.Misses);
        Assert.Equal(1, result.Evictions);
        Assert.SequenceEqual(new[] { 2, 3 }, result.ResidentTags);
    }

    // beginner mistake: leaving recency unchanged on LRU hits, causing recently used tags to be evicted like FIFO
    [Test("refreshes recency on hits under least-recently-used")]
    public static void RefreshesRecencyUnderLru()
    {
        var result = CacheReplacement.Simulate(new[] { 10, 20, 10, 30 }, 2, "lru");
        Assert.Equal(1, result.Hits);
        Assert.Equal(3, result.Misses);
        Assert.Equal(1, result.Evictions);
        Assert.SequenceEqual(new[] { 10, 30 }, result.ResidentTags);
    }

    [Test("preserves insertion order on hits under first-in first-out")]
    public static void PreservesOrderUnderFifo()
    {
        var result = CacheReplacement.Simulate(new[] { 10, 20, 10, 30 }, 2, "fifo");
        Assert.Equal(1, result.Hits);
        Assert.Equal(3, result.Misses);
        Assert.Equal(1, result.Evictions);
        Assert.SequenceEqual(new[] { 20, 30 }, result.ResidentTags);
    }

    [Test("rejects unknown policies and invalid way counts")]
    public static void RejectsInvalidInputs()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => CacheReplacement.Simulate(new[] { 1 }, 0, "lru"));
        Assert.Throws<ArgumentException>(() => CacheReplacement.Simulate(new[] { 1 }, 2, "lfu"));
        Assert.Throws<ArgumentOutOfRangeException>(() => CacheReplacement.Simulate(new[] { -1 }, 2, "lru"));
    }
}
