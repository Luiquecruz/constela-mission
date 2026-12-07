#nullable enable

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
    public ChainingHashTable(int bucketCount)
    {
        // TODO: validate bucketCount (1..100_000) and initialize lazy bucket storage
    }

    public int Set(string key, string value)
    {
        // TODO: update existing key in place or append to bucket chain
        return 0;
    }

    public ChainingLookupResult Get(string key)
    {
        // TODO: search bucket chain and return lookup status and comparisons
        return new ChainingLookupResult(false, null, 0);
    }

    public bool Delete(string key)
    {
        // TODO: remove matching key if found
        return false;
    }

    public ChainingStats Stats()
    {
        // TODO: compute table metrics
        return new ChainingStats(0, 0, 0.0, 0, 0);
    }
}
