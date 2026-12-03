using Dojo;

public static class HashDosDefenseTests
{
    [Test("detects quadratic collision flooding on unseeded anagram keys")]
    public static void DetectsUnseededFlooding()
    {
        var anagrams = new[] { "abc", "acb", "bac", "bca", "cab", "cba" };
        var result = HashDosDefense.SimulateHashFlood(anagrams, new HashFloodConfig(16, null, 2));
        Assert.Equal(new HashFloodSummary(15L, 6, 1, true), result);
    }

    // beginner mistake: checking seed truthiness instead of null, letting seed 0 fall back to unseeded hashing
    [Test("disperses crafted anagrams even when random seed equals zero")]
    public static void DispersesWithZeroSeed()
    {
        Assert.Equal(2290972270u, HashDosDefense.SeededHash32("hello", 0u));
        Assert.Equal(3982269189u, HashDosDefense.SeededHash32("hello", 42u));

        var anagrams = new[] { "abc", "acb", "bac", "bca", "cab", "cba" };
        var result = HashDosDefense.SimulateHashFlood(anagrams, new HashFloodConfig(16, 0u, 2));
        Assert.Equal(new HashFloodSummary(0L, 1, 0, false), result);
    }

    [Test("deduplicates repeated identical keys without inflating bucket chains")]
    public static void DeduplicatesRepeatedKeys()
    {
        var result = HashDosDefense.SimulateHashFlood(
            new[] { "abc", "acb", "abc", "abc" },
            new HashFloodConfig(16, null, 2));
        Assert.Equal(new HashFloodSummary(3L, 2, 0, false), result);
    }

    [Test("rejects invalid seeds, thresholds, bucket counts, and sparse inputs")]
    public static void RejectsInvalidConfigs()
    {
        Assert.Throws<ArgumentNullException>(() => HashDosDefense.SeededHash32(null!, 0u));
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            HashDosDefense.SimulateHashFlood(new[] { "a" }, new HashFloodConfig(0, 1u, 2)));
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            HashDosDefense.SimulateHashFlood(new[] { "a" }, new HashFloodConfig(4, 1u, 0)));
    }
}
