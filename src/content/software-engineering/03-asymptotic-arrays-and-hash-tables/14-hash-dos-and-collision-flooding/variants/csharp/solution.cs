#nullable enable
using System.Text;

public record HashFloodConfig(int BucketCount, uint? Seed, int MaxBucketThreshold);

public record HashFloodSummary(
    long TotalComparisons,
    int MaxBucketDepth,
    int DegradedBuckets,
    bool QuadraticRisk
);

public static class HashDosDefense
{
    private const int MaxBuckets = 100_000;

    private static uint UnseededByteSum(string key)
    {
        uint sum = 0;
        foreach (byte b in Encoding.UTF8.GetBytes(key))
        {
            unchecked
            {
                sum += b;
            }
        }
        return sum;
    }

    public static uint SeededHash32(string key, uint seed)
    {
        ArgumentNullException.ThrowIfNull(key);
        uint h = 0x811c9dc5u ^ seed;
        unchecked
        {
            foreach (byte b in Encoding.UTF8.GetBytes(key))
            {
                h ^= b;
                h *= 0x01000193u;
            }
            h ^= h >> 16;
            h *= 0x85ebca6bu;
            h ^= h >> 13;
            h *= 0xc2b2ae35u;
            h ^= h >> 16;
        }
        return h;
    }

    public static HashFloodSummary SimulateHashFlood(IReadOnlyList<string> keys, HashFloodConfig config)
    {
        ArgumentNullException.ThrowIfNull(keys);
        ArgumentNullException.ThrowIfNull(config);
        if (config.BucketCount < 1 || config.BucketCount > MaxBuckets)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "BucketCount must be between 1 and 100,000.");
        }
        if (config.MaxBucketThreshold < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "MaxBucketThreshold must be positive.");
        }

        var buckets = new Dictionary<int, List<string>>();
        long totalComparisons = 0;

        foreach (string key in keys)
        {
            ArgumentNullException.ThrowIfNull(key);
            uint hash = config.Seed is null
                ? UnseededByteSum(key)
                : SeededHash32(key, config.Seed.Value);
            int bucketIdx = (int)(hash % (uint)config.BucketCount);

            if (!buckets.TryGetValue(bucketIdx, out var chain))
            {
                buckets[bucketIdx] = new List<string> { key };
                continue;
            }

            int foundAt = chain.IndexOf(key);
            if (foundAt >= 0)
            {
                totalComparisons += foundAt + 1;
            }
            else
            {
                totalComparisons += chain.Count;
                chain.Add(key);
            }
        }

        int maxDepth = 0;
        int degraded = 0;
        foreach (var chain in buckets.Values)
        {
            if (chain.Count > maxDepth)
            {
                maxDepth = chain.Count;
            }
            if (chain.Count > config.MaxBucketThreshold)
            {
                degraded++;
            }
        }

        return new HashFloodSummary(totalComparisons, maxDepth, degraded, degraded > 0);
    }
}
