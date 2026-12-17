using Dojo;

public static class BloomFilterTests
{
    [Test("guarantees zero false negatives for every inserted key")]
    public static void GuaranteesZeroFalseNegatives()
    {
        var p = BloomMath.OptimalBloomParams(200, 0.01);
        var filter = new BloomFilter(p.BitCount, p.HashCount);
        Assert.Equal(0.0, filter.FillRatio(), 1e-9);
        Assert.Equal(0.0, filter.EstimatedFalsePositiveRate(), 1e-9);

        for (int i = 0; i < 100; i++)
        {
            filter.Add($"session:{i}");
        }
        for (int i = 0; i < 100; i++)
        {
            Assert.Equal(true, filter.MightContain($"session:{i}"));
        }
        Assert.Equal(true, filter.FillRatio() > 0.0 && filter.FillRatio() < 0.6);
    }

    // beginner mistake: returning true when any single hash bit matches instead of requiring all hash bits
    [Test("requires all hash probe bits to match before reporting possible presence")]
    public static void RequiresAllHashProbeBits()
    {
        var filter = new BloomFilter(64, 4);
        filter.Add("user:1");
        filter.Add("user:2");
        filter.Add("user:3");

        Assert.Equal(true, filter.MightContain("user:1"));
        Assert.Equal(false, filter.MightContain("probe:3"));
    }

    [Test("computes optimal sizing parameters and false positive estimates")]
    public static void ComputesOptimalParamsAndFpEstimates()
    {
        Assert.Equal(new BloomParams(9586, 7), BloomMath.OptimalBloomParams(1000, 0.01));

        var filter = new BloomFilter(1000, 7);
        for (int i = 0; i < 100; i++)
        {
            filter.Add($"k:{i}");
        }
        double expectedFp = Math.Pow(1.0 - Math.Exp((-7.0 * 100.0) / 1000.0), 7.0);
        Assert.Equal(expectedFp, filter.EstimatedFalsePositiveRate(), 1e-9);
    }

    [Test("rejects invalid bit sizes, hash counts, target rates, and non string keys")]
    public static void RejectsInvalidInputs()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new BloomFilter(4, 3));
        Assert.Throws<ArgumentOutOfRangeException>(() => new BloomFilter(64, 0));
        Assert.Throws<ArgumentOutOfRangeException>(() => new BloomFilter(64, 17));
        Assert.Throws<ArgumentOutOfRangeException>(() => BloomMath.OptimalBloomParams(0, 0.01));
        Assert.Throws<ArgumentOutOfRangeException>(() => BloomMath.OptimalBloomParams(100, 1.0));
        var filter = new BloomFilter(64, 3);
        Assert.Throws<ArgumentNullException>(() => filter.Add(null!));
        Assert.Throws<ArgumentNullException>(() => filter.MightContain(null!));
    }
}
