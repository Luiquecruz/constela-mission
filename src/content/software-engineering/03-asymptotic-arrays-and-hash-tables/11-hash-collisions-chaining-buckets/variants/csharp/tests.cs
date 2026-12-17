using Dojo;

public static class ChainingHashTableTests
{
    // beginner mistake: appending duplicate keys on set instead of updating the existing entry in place
    [Test("updates existing keys in place without growing size or duplicating entries")]
    public static void UpdatesExistingKeysInPlace()
    {
        var table = new ChainingHashTable(1);
        Assert.Equal(0, table.Set("alpha", "v1"));
        Assert.Equal(1, table.Set("beta", "b1"));
        Assert.Equal(1, table.Set("alpha", "v2"));
        Assert.Equal(2, table.Set("beta", "b2"));

        Assert.Equal(new ChainingLookupResult(true, "v2", 1), table.Get("alpha"));
        Assert.Equal(new ChainingLookupResult(true, "b2", 2), table.Get("beta"));
        Assert.Equal(new ChainingStats(2, 1, 2.0, 2, 1), table.Stats());
    }

    [Test("deletes keys cleanly and tracks missing lookup comparisons")]
    public static void DeletesKeysAndTracksMissComparisons()
    {
        var table = new ChainingHashTable(1);
        table.Set("k1", "1");
        table.Set("k2", "2");
        table.Set("k3", "3");

        Assert.Equal(new ChainingLookupResult(false, null, 3), table.Get("missing"));
        Assert.Equal(true, table.Delete("k2"));
        Assert.Equal(false, table.Delete("k2"));
        Assert.Equal(new ChainingLookupResult(true, "3", 2), table.Get("k3"));
        Assert.Equal(2, table.Stats().Size);
    }

    [Test("distributes entries across multiple buckets and reports load metrics")]
    public static void DistributesAcrossBuckets()
    {
        var table = new ChainingHashTable(8);
        for (int i = 0; i < 6; i++)
        {
            table.Set($"item-{i}", $"val-{i}");
        }
        var s = table.Stats();
        Assert.Equal(6, s.Size);
        Assert.Equal(8, s.BucketCount);
        Assert.Equal(0.75, s.LoadFactor, 1e-9);
        Assert.Equal(true, s.NonEmptyBuckets >= 1);
        Assert.Equal(true, s.MaxChainLength >= 1);
    }

    [Test("rejects invalid bucket counts and non string keys or values")]
    public static void RejectsInvalidInputs()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new ChainingHashTable(0));
        Assert.Throws<ArgumentOutOfRangeException>(() => new ChainingHashTable(100_001));
        var table = new ChainingHashTable(4);
        Assert.Throws<ArgumentNullException>(() => table.Set(null!, "ok"));
        Assert.Throws<ArgumentNullException>(() => table.Set("ok", null!));
        Assert.Throws<ArgumentNullException>(() => table.Get(null!));
    }
}
