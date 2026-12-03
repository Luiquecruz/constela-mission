#nullable enable
using System.Text;

public record ChainingLookupResult(bool Found, string? Value, int Comparisons);

public record ChainingStats(
    int Size,
    int BucketCount,
    double LoadFactor,
    int MaxChainLength,
    int NonEmptyBuckets
);

public sealed class ChainingHashTable
{
    private const int MaxBuckets = 100_000;
    private readonly int _bucketCount;
    private readonly Dictionary<int, List<(string Key, string Value)>> _buckets = new();
    private int _size;

    public ChainingHashTable(int bucketCount)
    {
        if (bucketCount < 1 || bucketCount > MaxBuckets)
        {
            throw new ArgumentOutOfRangeException(nameof(bucketCount), "Bucket count must be between 1 and 100,000.");
        }
        _bucketCount = bucketCount;
    }

    private int BucketIndex(string key)
    {
        ArgumentNullException.ThrowIfNull(key);
        uint hash = 0x811c9dc5u;
        foreach (byte b in Encoding.UTF8.GetBytes(key))
        {
            unchecked
            {
                hash ^= b;
                hash *= 0x01000193u;
            }
        }
        return (int)(hash % (uint)_bucketCount);
    }

    public int Set(string key, string value)
    {
        int idx = BucketIndex(key);
        ArgumentNullException.ThrowIfNull(value);

        if (!_buckets.TryGetValue(idx, out var chain))
        {
            _buckets[idx] = new List<(string, string)> { (key, value) };
            _size++;
            return 0;
        }

        for (int i = 0; i < chain.Count; i++)
        {
            if (chain[i].Key == key)
            {
                chain[i] = (key, value);
                return i + 1;
            }
        }

        int comparisons = chain.Count;
        chain.Add((key, value));
        _size++;
        return comparisons;
    }

    public ChainingLookupResult Get(string key)
    {
        int idx = BucketIndex(key);
        if (!_buckets.TryGetValue(idx, out var chain))
        {
            return new ChainingLookupResult(false, null, 0);
        }

        for (int i = 0; i < chain.Count; i++)
        {
            if (chain[i].Key == key)
            {
                return new ChainingLookupResult(true, chain[i].Value, i + 1);
            }
        }
        return new ChainingLookupResult(false, null, chain.Count);
    }

    public bool Delete(string key)
    {
        int idx = BucketIndex(key);
        if (!_buckets.TryGetValue(idx, out var chain))
        {
            return false;
        }

        for (int i = 0; i < chain.Count; i++)
        {
            if (chain[i].Key == key)
            {
                chain.RemoveAt(i);
                if (chain.Count == 0)
                {
                    _buckets.Remove(idx);
                }
                _size--;
                return true;
            }
        }
        return false;
    }

    public ChainingStats Stats()
    {
        int maxChain = 0;
        foreach (var chain in _buckets.Values)
        {
            if (chain.Count > maxChain)
            {
                maxChain = chain.Count;
            }
        }
        return new ChainingStats(_size, _bucketCount, (double)_size / _bucketCount, maxChain, _buckets.Count);
    }
}
