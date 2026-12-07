using Dojo;

public static class NonCryptoHashTests
{
    // beginner mistake: using signed 32-bit arithmetic or signed right shift producing negative hash values
    [Test("produces unsigned 32 bit utf8 fnv1a and avalanche hashes")]
    public static void ProducesUnsignedHashes()
    {
        Assert.Equal(2166136261u, NonCryptoHash.Fnv1a32(""));
        Assert.Equal(1335831723u, NonCryptoHash.Fnv1a32("hello"));
        Assert.Equal(2821410889u, NonCryptoHash.Fnv1a32("café"));
        Assert.Equal(0u, NonCryptoHash.AvalancheMix32(0u));
        Assert.Equal(1364076727u, NonCryptoHash.AvalancheMix32(1u));
        Assert.Equal(2290972270u, NonCryptoHash.AvalancheMix32(NonCryptoHash.Fnv1a32("hello")));
    }

    [Test("measures bucket load, empty buckets, and collision totals deterministically")]
    public static void MeasuresBucketDistribution()
    {
        var keys = new[] { "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k7" };
        var dist = NonCryptoHash.MeasureBucketDistribution(keys, 4, true);
        int total = 0;
        bool allNonNeg = true;
        int collisions = 0;
        int empty = 0;
        int maxLoad = 0;
        foreach (int c in dist.BucketCounts)
        {
            total += c;
            if (c < 0)
            {
                allNonNeg = false;
            }
            if (c > 1)
            {
                collisions += c - 1;
            }
            if (c == 0)
            {
                empty++;
            }
            if (c > maxLoad)
            {
                maxLoad = c;
            }
        }
        Assert.Equal(keys.Length, total);
        Assert.Equal(true, allNonNeg);
        Assert.Equal(collisions, dist.CollisionCount);
        Assert.Equal(empty, dist.EmptyBuckets);
        Assert.Equal(maxLoad, dist.MaxBucketLoad);
    }

    [Test("shows zero collisions for empty key sets across buckets")]
    public static void HandlesEmptyKeySet()
    {
        var dist = NonCryptoHash.MeasureBucketDistribution(Array.Empty<string>(), 4, true);
        Assert.SequenceEqual(new int[] { 0, 0, 0, 0 }, dist.BucketCounts);
        Assert.Equal(0, dist.MaxBucketLoad);
        Assert.Equal(4, dist.EmptyBuckets);
        Assert.Equal(0, dist.CollisionCount);
    }

    [Test("rejects invalid inputs, negative values, and out of range bucket counts")]
    public static void RejectsInvalidInputs()
    {
        Assert.Throws<ArgumentNullException>(() => NonCryptoHash.Fnv1a32(null!));
        Assert.Throws<ArgumentOutOfRangeException>(() => NonCryptoHash.MeasureBucketDistribution(new[] { "a" }, 0));
        Assert.Throws<ArgumentNullException>(() => NonCryptoHash.MeasureBucketDistribution(null!, 4));
    }
}
