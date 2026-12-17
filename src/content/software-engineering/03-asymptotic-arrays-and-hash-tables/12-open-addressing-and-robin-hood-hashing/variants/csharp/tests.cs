using Dojo;

public static class OpenAddressingTableTests
{
    // beginner mistake: clearing deleted slots back to EMPTY instead of tombstones, breaking later probe lookups
    [Test("preserves lookup chains across deletions with tombstones")]
    public static void PreservesLookupChainsWithTombstones()
    {
        var table = new OpenAddressingTable(5, "linear", _ => 1u);
        Assert.Equal(new InsertResult(1, 0), table.Insert("k1", "v1"));
        Assert.Equal(new InsertResult(2, 0), table.Insert("k2", "v2"));
        Assert.Equal(new InsertResult(3, 0), table.Insert("k3", "v3"));

        Assert.Equal(true, table.Delete("k2"));
        Assert.Equal(false, table.Delete("k2"));
        Assert.Equal(new LookupResult(true, "v3", 3), table.Get("k3"));

        Assert.Equal(true, table.Insert("k4", "v4").Probes >= 2);
        Assert.Equal(true, table.Get("k4").Found);
        Assert.Equal(0, table.Stats().Tombstones);
        Assert.Equal(3, table.Stats().Size);
    }

    [Test("balances probe distances and terminates misses early under robin hood hashing")]
    public static void BalancesDistancesAndStopsEarly()
    {
        var hashes = new Dictionary<string, uint> { ["a"] = 0u, ["b"] = 1u, ["c"] = 0u, ["missing"] = 0u };
        var table = new OpenAddressingTable(5, "robin-hood", k => hashes.GetValueOrDefault(k, 0u));

        Assert.Equal(new InsertResult(1, 0), table.Insert("a", "1"));
        Assert.Equal(new InsertResult(1, 0), table.Insert("b", "2"));
        Assert.Equal(new InsertResult(3, 1), table.Insert("c", "3"));

        Assert.Equal(1, table.Stats().MaxProbeDistance);
        Assert.Equal(new LookupResult(true, "2", 2), table.Get("b"));
        Assert.Equal(new LookupResult(true, "3", 2), table.Get("c"));
        Assert.Equal(new LookupResult(false, null, 3), table.Get("missing"));
    }

    [Test("updates existing keys in place without exceeding table capacity")]
    public static void UpdatesExistingKeysInPlace()
    {
        var table = new OpenAddressingTable(2, "linear", _ => 0u);
        table.Insert("x", "1");
        table.Insert("y", "2");
        Assert.Equal(new InsertResult(2, 0), table.Insert("y", "20"));
        Assert.Equal(new LookupResult(true, "20", 2), table.Get("y"));
        Assert.Throws<InvalidOperationException>(() => table.Insert("z", "3"));
    }

    [Test("rejects invalid capacities, strategies, and key types")]
    public static void RejectsInvalidInputs()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new OpenAddressingTable(0));
        Assert.Throws<ArgumentOutOfRangeException>(() => new OpenAddressingTable(100_001));
        Assert.Throws<ArgumentException>(() => new OpenAddressingTable(4, "quadratic"));
        var table = new OpenAddressingTable(4);
        Assert.Throws<ArgumentNullException>(() => table.Insert(null!, "v"));
        Assert.Throws<ArgumentNullException>(() => table.Insert("k", null!));
    }

    [Test("keeps robin hood lookups accurate after reusing tombstone slots")]
    public static void KeepsLookupsAccurateAfterTombstoneReuse()
    {
        var hashes = new Dictionary<string, uint> { ["a"] = 0u, ["b"] = 0u, ["c"] = 0u, ["d"] = 1u };
        var table = new OpenAddressingTable(5, "robin-hood", k => hashes.GetValueOrDefault(k, 0u));
        table.Insert("a", "1");
        table.Insert("b", "2");
        table.Insert("c", "3");
        Assert.Equal(true, table.Delete("b"));
        table.Insert("d", "4");

        Assert.Equal(new LookupResult(true, "3", 3), table.Get("c"));
        Assert.Equal(3, table.Insert("c", "30").Probes);
        Assert.Equal(new LookupResult(true, "30", 3), table.Get("c"));
        Assert.Equal(3, table.Stats().Size);
    }
}
