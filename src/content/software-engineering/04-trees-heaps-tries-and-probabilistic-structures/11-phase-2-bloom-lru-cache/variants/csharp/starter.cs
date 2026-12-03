using System;
using System.Collections.Generic;

public sealed record BloomLruConfig(int Capacity, int BitCount, int HashCount);

public sealed record CacheLookupResult(bool Found, string? Value, string Source);

public sealed record BloomLruStats(
    int LruSize,
    int Capacity,
    int LruHits,
    int BloomRejects,
    int StoreReads,
    int FalsePositives,
    int Evictions
);

public sealed class BloomLruCache
{
    public BloomLruCache(BloomLruConfig config, IDictionary<string, string> backingStore)
    {
        throw new NotImplementedException();
    }

    public CacheLookupResult Get(string key)
    {
        throw new NotImplementedException();
    }

    public void Put(string key, string value)
    {
        throw new NotImplementedException();
    }

    public BloomLruStats Stats()
    {
        throw new NotImplementedException();
    }
}
