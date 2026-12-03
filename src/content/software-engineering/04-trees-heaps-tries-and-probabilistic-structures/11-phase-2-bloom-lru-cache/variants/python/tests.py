@test("serves hot keys from lru and blocks missing keys at the bloom filter")
def _():
    cache = mod.BloomLruCache(
        {"capacity": 2, "bit_count": 512, "hash_count": 4},
        {"user:1": "Alice", "user:2": "Bob"},
    )

    assert cache.get("user:1") == {"found": True, "value": "Alice", "source": "store"}
    assert cache.get("user:1") == {"found": True, "value": "Alice", "source": "lru"}
    assert cache.get("user:missing:999") == {
        "found": False,
        "value": None,
        "source": "bloom-reject",
    }

    assert cache.stats() == {
        "lru_size": 1,
        "capacity": 2,
        "lru_hits": 1,
        "bloom_rejects": 1,
        "store_reads": 1,
        "false_positives": 0,
        "evictions": 0,
    }


@test("evicts least recently used entries and reloads them from store")
def _():
    cache = mod.BloomLruCache(
        {"capacity": 2, "bit_count": 512, "hash_count": 4},
        {"a": "alpha", "b": "beta", "c": "gamma"},
    )

    assert cache.get("a")["source"] == "store"
    assert cache.get("b")["source"] == "store"
    assert cache.get("a")["source"] == "lru"
    assert cache.get("c")["source"] == "store"

    assert cache.get("a") == {"found": True, "value": "alpha", "source": "lru"}
    assert cache.get("b") == {"found": True, "value": "beta", "source": "store"}

    stats = cache.stats()
    assert stats["lru_size"] == 2
    assert stats["evictions"] == 2
    assert stats["lru_hits"] == 2
    assert stats["store_reads"] == 4


# beginner mistake: forgetting to register put keys in the bloom filter, causing false negatives after lru eviction
@test("registers written keys in the bloom filter so evicted keys still load from store")
def _():
    cache = mod.BloomLruCache(
        {"capacity": 2, "bit_count": 512, "hash_count": 4},
        {},
    )

    cache.put("k1", "v1")
    cache.put("k1", "v1-updated")
    cache.put("k2", "v2")
    cache.put("k3", "v3")

    assert cache.stats()["evictions"] == 1

    reloaded = cache.get("k1")
    assert reloaded == {"found": True, "value": "v1-updated", "source": "store"}
    assert cache.stats()["bloom_rejects"] == 0


@test("reports false positives accurately when bloom bitset saturates and rejects invalid configs")
async def _():
    backing = {f"seed:{i}": f"val:{i}" for i in range(60)}
    saturated = mod.BloomLruCache(
        {"capacity": 2, "bit_count": 8, "hash_count": 1},
        backing,
    )

    probe = saturated.get("never:inserted:probe")
    assert probe == {
        "found": False,
        "value": None,
        "source": "false-positive-miss",
    }
    assert saturated.stats()["false_positives"] == 1
    assert saturated.stats()["store_reads"] == 1
    assert saturated.stats()["lru_size"] == 0

    await capture_error(lambda: mod.BloomLruCache({"capacity": 0, "bit_count": 64, "hash_count": 2}, {}))
    await capture_error(lambda: mod.BloomLruCache({"capacity": 2, "bit_count": 4, "hash_count": 2}, {}))
    await capture_error(lambda: mod.BloomLruCache({"capacity": 2, "bit_count": 64, "hash_count": 0}, {}))
    await capture_error(lambda: mod.BloomLruCache({"capacity": True, "bit_count": 64, "hash_count": 2}, {}))
