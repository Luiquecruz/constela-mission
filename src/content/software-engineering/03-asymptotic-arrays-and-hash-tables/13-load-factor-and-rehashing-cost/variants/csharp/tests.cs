using Dojo;

public static class LoadFactorAnalysisTests
{
    // beginner mistake: treating duplicate key updates as new entries that grow size and trigger extra rehashes
    [Test("ignores duplicate key updates when tracking load factor and rehashes")]
    public static void IgnoresDuplicateKeysOnRehash()
    {
        var result = LoadFactorAnalysis.SimulateRehashing(
            new[] { "a", "b", "c", "a", "b", "c", "d", "e" },
            new RehashConfig(4, 0.75, 2.0));

        Assert.Equal(5, result.UniqueKeys);
        Assert.Equal(8L, result.FinalCapacity);
        Assert.Equal(0.625, result.FinalLoadFactor, 1e-9);
        Assert.Equal(1, result.RehashCount);
        Assert.Equal(3L, result.TotalRehashedEntries);
        Assert.Equal(3, result.MaxSingleRehashEntries);
    }

    [Test("handles cascading growth thresholds and empty key lists")]
    public static void HandlesCascadingGrowthAndEmptyKeys()
    {
        var empty = LoadFactorAnalysis.SimulateRehashing(
            Array.Empty<string>(),
            new RehashConfig(4, 0.75, 2.0));
        Assert.Equal(new RehashSummary(0, 4L, 0.0, 0, 0L, 0), empty);

        var lowLoad = LoadFactorAnalysis.SimulateRehashing(
            new[] { "k1", "k2", "k3" },
            new RehashConfig(1, 0.5, 2.0));
        Assert.Equal(3, lowLoad.UniqueKeys);
        Assert.Equal(8L, lowLoad.FinalCapacity);
        Assert.Equal(3, lowLoad.RehashCount);
        Assert.Equal(3L, lowLoad.TotalRehashedEntries);
    }

    [Test("computes analytical expected probes across load factors")]
    public static void ComputesAnalyticalExpectedProbes()
    {
        var half = LoadFactorAnalysis.EstimateExpectedProbes(0.5);
        Assert.Equal(1.25, half.ChainingAvg, 1e-9);
        Assert.Equal(1.5, half.LinearProbingHitAvg, 1e-9);
        Assert.Equal(2.5, half.LinearProbingMissAvg, 1e-9);

        var high = LoadFactorAnalysis.EstimateExpectedProbes(0.8);
        Assert.Equal(1.4, high.ChainingAvg, 1e-9);
        Assert.Equal(3.0, high.LinearProbingHitAvg, 1e-9);
        Assert.Equal(13.0, high.LinearProbingMissAvg, 1e-9);
    }

    [Test("rejects invalid capacities, load bounds, and sparse key arrays")]
    public static void RejectsInvalidConfigs()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            LoadFactorAnalysis.SimulateRehashing(new[] { "a" }, new RehashConfig(0, 0.75)));
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            LoadFactorAnalysis.SimulateRehashing(new[] { "a" }, new RehashConfig(4, 1.5)));
        Assert.Throws<ArgumentOutOfRangeException>(() => LoadFactorAnalysis.EstimateExpectedProbes(1.0));
        Assert.Throws<ArgumentOutOfRangeException>(() => LoadFactorAnalysis.EstimateExpectedProbes(-0.1));
    }
}
