using Dojo;

public static class PrefixTrieTests
{
    // beginner mistake: treating any existing prefix path as a complete word without checking the terminal marker
    [Test("distinguishes exact word matches from shared prefixes")]
    public static void DistinguishesExactMatchesFromPrefixes()
    {
        var trie = new PrefixTrie();
        Assert.Equal(false, trie.StartsWith(""));

        trie.Insert("application", "svc-app");
        Assert.Equal(true, trie.StartsWith("app"));
        Assert.Equal(new TrieLookupResult(false, null), trie.Search("app"));
        Assert.Equal(new TrieLookupResult(true, "svc-app"), trie.Search("application"));

        trie.Insert("app", "short-app");
        trie.Insert("app", "updated-app");
        Assert.Equal(2, trie.Size);
        Assert.Equal(new TrieLookupResult(true, "updated-app"), trie.Search("app"));
    }

    [Test("returns lexicographically ordered autocomplete matches up to limit")]
    public static void ReturnsOrderedAutocompleteMatches()
    {
        var trie = new PrefixTrie();
        trie.Insert("route/users", "1");
        trie.Insert("route/auth", "2");
        trie.Insert("route/billing", "3");
        trie.Insert("route/admin", "4");
        trie.Insert("health", "5");

        Assert.SequenceEqual(new[] { "route/admin", "route/auth" }, trie.Autocomplete("route/", 2));
        Assert.SequenceEqual(
            new[] { "route/admin", "route/auth", "route/billing", "route/users" },
            trie.Autocomplete("route/", 10));
        Assert.SequenceEqual(Array.Empty<string>(), trie.Autocomplete("missing", 5));
        Assert.SequenceEqual(Array.Empty<string>(), trie.Autocomplete("route/", 0));
    }

    [Test("prunes orphaned trie nodes after deleting keys cleanly")]
    public static void PrunesOrphanedNodesOnDelete()
    {
        var trie = new PrefixTrie();
        trie.Insert("car", "v1");
        trie.Insert("card", "v2");
        Assert.Equal(5, trie.NodeCount);

        Assert.Equal(false, trie.Delete("ca"));
        Assert.Equal(true, trie.Delete("card"));
        Assert.Equal(1, trie.Size);
        Assert.Equal(4, trie.NodeCount);
        Assert.Equal(new TrieLookupResult(false, null), trie.Search("card"));
        Assert.Equal(new TrieLookupResult(true, "v1"), trie.Search("car"));

        Assert.Equal(true, trie.Delete("car"));
        Assert.Equal(0, trie.Size);
        Assert.Equal(1, trie.NodeCount);
        Assert.Equal(false, trie.StartsWith("c"));
    }

    [Test("rejects empty keys, invalid limits, and non string inputs")]
    public static void RejectsInvalidInputs()
    {
        var trie = new PrefixTrie();
        Assert.Throws<ArgumentException>(() => trie.Insert("", "v"));
        Assert.Throws<ArgumentNullException>(() => trie.Insert("ok", null!));
        Assert.Throws<ArgumentException>(() => trie.Search(""));
        Assert.Throws<ArgumentOutOfRangeException>(() => trie.Autocomplete("a", -1));
        Assert.Throws<ArgumentException>(() => trie.Delete(""));
    }
}
