using Dojo;

public static class RadixTreeTests
{
    // beginner mistake: failing to split a compressed edge when keys share only a partial prefix
    [Test("splits compressed edges cleanly on diverging and prefix keys")]
    public static void SplitsCompressedEdgesCleanly()
    {
        var tree = new RadixTree();
        tree.Insert("romane", "v1");
        Assert.Equal(new RadixStats(1, 2, 1), tree.Stats());

        tree.Insert("romanus", "v2");
        tree.Insert("rom", "v3");
        tree.Insert("rom", "v3-updated");

        Assert.Equal(new RadixLookupResult(true, "v1"), tree.Get("romane"));
        Assert.Equal(new RadixLookupResult(true, "v2"), tree.Get("romanus"));
        Assert.Equal(new RadixLookupResult(true, "v3-updated"), tree.Get("rom"));
        Assert.Equal(new RadixLookupResult(false, null), tree.Get("roma"));
        Assert.Equal(3, tree.Stats().Size);
        Assert.Equal(5, tree.Stats().NodeCount);
    }

    [Test("resolves longest matching route prefix accurately")]
    public static void ResolvesLongestMatchingPrefix()
    {
        var router = new RadixTree();
        router.Insert("/api", "api-root");
        router.Insert("/api/v1/users", "users-v1");
        router.Insert("/api/v1/users/profile", "user-profile");

        Assert.Equal(
            new PrefixMatchResult("/api/v1/users", "users-v1"),
            router.LongestPrefixMatch("/api/v1/users/42"));
        Assert.Equal(
            new PrefixMatchResult("/api", "api-root"),
            router.LongestPrefixMatch("/api/v1/other"));
        Assert.Equal(
            new PrefixMatchResult(null, null),
            router.LongestPrefixMatch("/health"));
    }

    [Test("merges single child chains back together after deletion")]
    public static void MergesSingleChildChainsOnDelete()
    {
        var tree = new RadixTree();
        tree.Insert("romane", "1");
        tree.Insert("romanus", "2");
        Assert.Equal(4, tree.Stats().NodeCount);

        Assert.Equal(false, tree.Delete("roman"));
        Assert.Equal(true, tree.Delete("romanus"));
        Assert.Equal(new RadixStats(1, 2, 1), tree.Stats());
        Assert.Equal(new RadixLookupResult(true, "1"), tree.Get("romane"));

        Assert.Equal(true, tree.Delete("romane"));
        Assert.Equal(new RadixStats(0, 1, 0), tree.Stats());
    }

    [Test("rejects empty keys and non string inputs")]
    public static void RejectsInvalidInputs()
    {
        var tree = new RadixTree();
        Assert.Throws<ArgumentException>(() => tree.Insert("", "v"));
        Assert.Throws<ArgumentNullException>(() => tree.Insert("ok", null!));
        Assert.Throws<ArgumentException>(() => tree.Get(""));
        Assert.Throws<ArgumentNullException>(() => tree.LongestPrefixMatch(null!));
        Assert.Throws<ArgumentException>(() => tree.Delete(""));
    }
}
