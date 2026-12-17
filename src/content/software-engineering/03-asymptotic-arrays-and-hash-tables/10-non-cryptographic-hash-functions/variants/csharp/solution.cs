#nullable enable
using System.Text;

public record BucketDistribution(
    IReadOnlyList<int> BucketCounts,
    int MaxBucketLoad,
    int EmptyBuckets,
    int CollisionCount
);

public static class NonCryptoHash
{
    private const int MaxBuckets = 100_000;

    public static uint Fnv1a32(string text)
    {
        ArgumentNullException.ThrowIfNull(text);
        uint hash = 0x811c9dc5u;
        foreach (byte b in Encoding.UTF8.GetBytes(text))
        {
            unchecked
            {
                hash ^= b;
                hash *= 0x01000193u;
            }
        }
        return hash;
    }

    public static uint AvalancheMix32(uint value)
    {
        uint h = value;
        unchecked
        {
            h ^= h >> 16;
            h *= 0x85ebca6bu;
            h ^= h >> 13;
            h *= 0xc2b2ae35u;
            h ^= h >> 16;
        }
        return h;
    }

    public static BucketDistribution MeasureBucketDistribution(
        IReadOnlyList<string> keys,
        int bucketCount,
        bool useAvalanche = true)
    {
        ArgumentNullException.ThrowIfNull(keys);
        if (bucketCount < 1 || bucketCount > MaxBuckets)
        {
            throw new ArgumentOutOfRangeException(nameof(bucketCount), "Bucket count must be between 1 and 100,000.");
        }

        int[] counts = new int[bucketCount];
        foreach (string key in keys)
        {
            ArgumentNullException.ThrowIfNull(key);
            uint baseHash = Fnv1a32(key);
            uint mixed = useAvalanche ? AvalancheMix32(baseHash) : baseHash;
            counts[mixed % (uint)bucketCount]++;
        }

        int maxLoad = 0;
        int empty = 0;
        int collisions = 0;
        foreach (int c in counts)
        {
            if (c > maxLoad)
            {
                maxLoad = c;
            }
            if (c == 0)
            {
                empty++;
            }
            else if (c > 1)
            {
                collisions += c - 1;
            }
        }

        return new BucketDistribution(counts, maxLoad, empty, collisions);
    }
}
