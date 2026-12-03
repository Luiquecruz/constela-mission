using System;
using System.Collections.Generic;
using Dojo;

public static class BloomLruCacheTests
{
    [Test("serves hot keys from lru and blocks missing keys at the bloom filter")]
    public static void ServesHotKeysAndBlocksMissing()
    {
        var cache = new BloomLruCache(
            new BloomLruConfig(2, 512, 4),
            new Dictionary<string, string>
            {
                ["user:1"] = "Alice",
                ["user:2"] = "Bob",
            }
        );

        Assert.Equal(new CacheLookupResult(true, "Alice", "store"), cache.Get("user:1"));
        Assert.Equal(new CacheLookupResult(true, "Alice", "lru"), cache.Get("user:1"));
        Assert.Equal(new CacheLookupResult(false, null, "bloom-reject"), cache.Get("user:missing:999"));

        Assert.Equal(new BloomLruStats(1, 2, 1, 1, 1, 0, 0), cache.Stats());
    }

    [Test("evicts least recently used entries and reloads them from store")]
    public static void EvictsLeastRecentlyUsedAndReloads()
    {
        var cache = new BloomLruCache(
            new BloomLruConfig(2, 512, 4),
            new Dictionary<string, string>
            {
                ["a"] = "alpha",
                ["b"] = "beta",
                ["c"] = "gamma",
            }
        );

        Assert.Equal("store", cache.Get("a").Source);
        Assert.Equal("store", cache.Get("b").Source);
        Assert.Equal("lru", cache.Get("a").Source);
        Assert.Equal("store", cache.Get("c").Source);

        Assert.Equal(new CacheLookupResult(true, "alpha", "lru"), cache.Get("a"));
        Assert.Equal(new CacheLookupResult(true, "beta", "store"), cache.Get("b"));

        var stats = cache.Stats();
        Assert.Equal(2, stats.LruSize);
        Assert.Equal(2, stats.Evictions);
        Assert.Equal(2, stats.LruHits);
        Assert.Equal(4, stats.StoreReads);
    }

    // beginner mistake: forgetting to register put keys in the bloom filter, causing false negatives after lru eviction
    [Test("registers written keys in the bloom filter so evicted keys still load from store")]
    public static void RegistersWrittenKeysInBloomFilter()
    {
        var cache = new BloomLruCache(
            new BloomLruConfig(2, 512, 4),
            new Dictionary<string, string>()
        );

        cache.Put("k1", "v1");
        cache.Put("k1", "v1-updated");
        cache.Put("k2", "v2");
        cache.Put("k3", "v3");

        Assert.Equal(1, cache.Stats().Evictions);

        var reloaded = cache.Get("k1");
        Assert.Equal(new CacheLookupResult(true, "v1-updated", "store"), reloaded);
        Assert.Equal(0, cache.Stats().BloomRejects);
    }

    [Test("reports false positives accurately when bloom bitset saturates and rejects invalid configs")]
    public static void ReportsFalsePositivesAndRejectsInvalidConfigs()
    {
        var backing = new Dictionary<string, string>();
        for (int i = 0; i < 60; i++)
        {
            backing[$"seed:{i}"] = $"val:{i}";
        }
        var saturated = new BloomLruCache(new BloomLruConfig(2, 8, 1), backing);

        var probe = saturated.Get("never:inserted:probe");
        Assert.Equal(new CacheLookupResult(false, null, "false-positive-miss"), probe);
        Assert.Equal(1, saturated.Stats().FalsePositives);
        Assert.Equal(1, saturated.Stats().StoreReads);
        Assert.Equal(0, saturated.Stats().LruSize);

        Assert.Throws<ArgumentOutOfRangeException>(() =>
            new BloomLruCache(new BloomLruConfig(0, 64, 2), new Dictionary<string, string>())
        );
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            new BloomLruCache(new BloomLruConfig(2, 4, 2), new Dictionary<string, string>())
        );
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            new BloomLruCache(new BloomLruConfig(2, 64, 0), new Dictionary<string, string>())
        );
    }
}
