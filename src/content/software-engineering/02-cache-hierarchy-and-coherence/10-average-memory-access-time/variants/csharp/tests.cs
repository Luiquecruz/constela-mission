using Dojo;

public static class AmatCalculatorTests
{
    [Test("computes single-level cache access time with memory penalty")]
    public static void ComputesSingleLevel()
    {
        var report = AmatCalculator.Compute(new[] { new CacheLevel("L1", 1.0, 0.05) }, 100.0);
        Assert.Equal(6.0, report.AmatNs, 1e-9);
        Assert.Equal(2, report.Breakdown.Count);
    }

    [Test("chains nested penalties across three cache levels and memory")]
    public static void ChainsThreeLevels()
    {
        var report = AmatCalculator.Compute(
            new[]
            {
                new CacheLevel("L1", 1.0, 0.05),
                new CacheLevel("L2", 4.0, 0.2),
                new CacheLevel("L3", 15.0, 0.25),
            },
            100.0);
        Assert.Equal(1.6, report.AmatNs, 1e-9);
    }

    // beginner mistake: adding local miss rates flatly instead of multiplying upstream reach probabilities
    [Test("multiplies cumulative miss rates instead of adding flat rates")]
    public static void MultipliesCumulativeMissRates()
    {
        var report = AmatCalculator.Compute(
            new[]
            {
                new CacheLevel("L1", 1.0, 0.1),
                new CacheLevel("L2", 5.0, 0.2),
            },
            100.0);
        Assert.Equal(3.5, report.AmatNs, 1e-9);
    }

    [Test("reports per-level latency contributions summing to total time")]
    public static void ReportsBreakdownSum()
    {
        var report = AmatCalculator.Compute(
            new[]
            {
                new CacheLevel("L1", 1.0, 0.05),
                new CacheLevel("L2", 4.0, 0.2),
                new CacheLevel("L3", 15.0, 0.25),
            },
            100.0);
        Assert.SequenceEqual(new[] { "L1", "L2", "L3", "RAM" }, report.Breakdown.Select(b => b.Name));
        Assert.Equal(1.0, report.Breakdown[0].ContributionNs, 1e-9);
        Assert.Equal(0.2, report.Breakdown[1].ContributionNs, 1e-9);
        Assert.Equal(0.15, report.Breakdown[2].ContributionNs, 1e-9);
        Assert.Equal(0.25, report.Breakdown[3].ContributionNs, 1e-9);
        Assert.Equal(report.AmatNs, report.Breakdown.Sum(b => b.ContributionNs), 1e-9);
    }

    [Test("rejects empty hierarchies and out-of-range miss rates")]
    public static void RejectsInvalidInputs()
    {
        Assert.Throws<ArgumentException>(() => AmatCalculator.Compute(Array.Empty<CacheLevel>(), 100.0));
        Assert.Throws<ArgumentOutOfRangeException>(() => AmatCalculator.Compute(new[] { new CacheLevel("L1", 1.0, 1.2) }, 100.0));
        Assert.Throws<ArgumentOutOfRangeException>(() => AmatCalculator.Compute(new[] { new CacheLevel("L1", -1.0, 0.1) }, 100.0));
        Assert.Throws<ArgumentOutOfRangeException>(() => AmatCalculator.Compute(new[] { new CacheLevel("L1", 1.0, 0.1) }, -5.0));
    }
}
