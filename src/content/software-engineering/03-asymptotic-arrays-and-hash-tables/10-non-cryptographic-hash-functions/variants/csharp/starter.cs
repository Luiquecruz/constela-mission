#nullable enable

public record BucketDistribution(
    IReadOnlyList<int> BucketCounts,
    int MaxBucketLoad,
    int EmptyBuckets,
    int CollisionCount
);

public static class NonCryptoHash
{
    public static uint Fnv1a32(string text)
    {
        // TODO: compute unsigned 32-bit UTF-8 FNV-1a hash
        return 0u;
    }

    public static uint AvalancheMix32(uint value)
    {
        // TODO: apply Murmur3 fmix32 finalizer on uint
        return 0u;
    }

    public static BucketDistribution MeasureBucketDistribution(
        IReadOnlyList<string> keys,
        int bucketCount,
        bool useAvalanche = true)
    {
        // TODO: hash keys across bucketCount buckets and summarize distribution
        return new BucketDistribution(Array.Empty<int>(), 0, 0, 0);
    }
}
