using System;
using System.Collections.Generic;
using System.Text;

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
    private const int MaxCapacity = 100_000;
    private const int MaxBits = 1_000_000;
    private const int MaxHashes = 16;

    private readonly int _capacity;
    private readonly int _bitCount;
    private readonly int _hashCount;
    private readonly byte[] _bloomBytes;
    private readonly Dictionary<string, string> _store = new(StringComparer.Ordinal);
    private readonly Dictionary<string, LinkedListNode<(string Key, string Value)>> _lruIndex = new(StringComparer.Ordinal);
    private readonly LinkedList<(string Key, string Value)> _lruOrder = new();

    private int _lruHits;
    private int _bloomRejects;
    private int _storeReads;
    private int _falsePositives;
    private int _evictions;

    public BloomLruCache(BloomLruConfig config, IDictionary<string, string> backingStore)
    {
        if (config is null)
        {
            throw new ArgumentNullException(nameof(config));
        }
        if (backingStore is null)
        {
            throw new ArgumentNullException(nameof(backingStore));
        }
        if (config.Capacity < 1 || config.Capacity > MaxCapacity)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "Capacity must be between 1 and 100,000");
        }
        if (config.BitCount < 8 || config.BitCount > MaxBits)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "BitCount must be between 8 and 1,000,000");
        }
        if (config.HashCount < 1 || config.HashCount > MaxHashes)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "HashCount must be between 1 and 16");
        }

        _capacity = config.Capacity;
        _bitCount = config.BitCount;
        _hashCount = config.HashCount;
        _bloomBytes = new byte[(_bitCount + 7) / 8];

        foreach (var pair in backingStore)
        {
            if (pair.Key is null || pair.Value is null)
            {
                throw new ArgumentException("Backing store keys and values must not be null", nameof(backingStore));
            }
            _store[pair.Key] = pair.Value;
            BloomAdd(pair.Key);
        }
    }

    private static uint Fnv1a32Seeded(byte[] bytes, uint seed)
    {
        unchecked
        {
            uint h = 0x811c9dc5u ^ seed;
            for (int i = 0; i < bytes.Length; i++)
            {
                h ^= bytes[i];
                h *= 0x01000193u;
            }
            return h;
        }
    }

    private static uint Fmix32(uint h)
    {
        unchecked
        {
            h ^= h >> 16;
            h *= 0x85ebca6bu;
            h ^= h >> 13;
            h *= 0xc2b2ae35u;
            h ^= h >> 16;
            return h;
        }
    }

    private static (uint H1, uint H2) PairHashes(string key)
    {
        byte[] raw = Encoding.UTF8.GetBytes(key);
        uint h1 = Fmix32(Fnv1a32Seeded(raw, 0u));
        uint h2 = Fmix32(Fnv1a32Seeded(raw, 0x9e3779b9u)) | 1u;
        return (h1, h2);
    }

    private void BloomAdd(string key)
    {
        var (h1, h2) = PairHashes(key);
        for (int i = 0; i < _hashCount; i++)
        {
            int bitIndex = (int)(((ulong)h1 + (ulong)(uint)i * (ulong)h2) % (ulong)_bitCount);
            _bloomBytes[bitIndex >> 3] |= (byte)(1 << (bitIndex & 7));
        }
    }

    private bool BloomMightContain(string key)
    {
        var (h1, h2) = PairHashes(key);
        for (int i = 0; i < _hashCount; i++)
        {
            int bitIndex = (int)(((ulong)h1 + (ulong)(uint)i * (ulong)h2) % (ulong)_bitCount);
            if ((_bloomBytes[bitIndex >> 3] & (1 << (bitIndex & 7))) == 0)
            {
                return false;
            }
        }
        return true;
    }

    private void UpsertLru(string key, string value)
    {
        if (_lruIndex.TryGetValue(key, out var existing))
        {
            existing.Value = (key, value);
            _lruOrder.Remove(existing);
            _lruOrder.AddFirst(existing);
            return;
        }

        if (_lruIndex.Count >= _capacity)
        {
            var victim = _lruOrder.Last;
            if (victim is not null)
            {
                _lruOrder.RemoveLast();
                _lruIndex.Remove(victim.Value.Key);
                _evictions++;
            }
        }

        var node = _lruOrder.AddFirst((key, value));
        _lruIndex[key] = node;
    }

    public CacheLookupResult Get(string key)
    {
        if (key is null)
        {
            throw new ArgumentNullException(nameof(key));
        }

        if (_lruIndex.TryGetValue(key, out var node))
        {
            _lruOrder.Remove(node);
            _lruOrder.AddFirst(node);
            _lruHits++;
            return new CacheLookupResult(true, node.Value.Value, "lru");
        }

        if (!BloomMightContain(key))
        {
            _bloomRejects++;
            return new CacheLookupResult(false, null, "bloom-reject");
        }

        _storeReads++;
        if (_store.TryGetValue(key, out string? stored))
        {
            UpsertLru(key, stored);
            return new CacheLookupResult(true, stored, "store");
        }

        _falsePositives++;
        return new CacheLookupResult(false, null, "false-positive-miss");
    }

    public void Put(string key, string value)
    {
        if (key is null)
        {
            throw new ArgumentNullException(nameof(key));
        }
        if (value is null)
        {
            throw new ArgumentNullException(nameof(value));
        }

        _store[key] = value;
        BloomAdd(key);
        UpsertLru(key, value);
    }

    public BloomLruStats Stats()
    {
        return new BloomLruStats(
            _lruIndex.Count,
            _capacity,
            _lruHits,
            _bloomRejects,
            _storeReads,
            _falsePositives,
            _evictions
        );
    }
}
