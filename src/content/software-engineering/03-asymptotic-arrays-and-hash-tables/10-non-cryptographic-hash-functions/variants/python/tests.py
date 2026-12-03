# beginner mistake: using signed 32-bit arithmetic or signed right shift producing negative hash values
@test("produces unsigned 32 bit utf8 fnv1a and avalanche hashes")
def _():
    assert mod.fnv1a_32("") == 2166136261
    assert mod.fnv1a_32("hello") == 1335831723
    assert mod.fnv1a_32("café") == 2821410889
    assert mod.avalanche_mix_32(0) == 0
    assert mod.avalanche_mix_32(1) == 1364076727
    assert mod.avalanche_mix_32(mod.fnv1a_32("hello")) == 2290972270


@test("measures bucket load, empty buckets, and collision totals deterministically")
def _():
    keys = ["k0", "k1", "k2", "k3", "k4", "k5", "k6", "k7"]
    dist = mod.measure_bucket_distribution(keys, 4, True)
    assert sum(dist["bucket_counts"]) == len(keys)
    assert all(c >= 0 for c in dist["bucket_counts"])
    assert dist["collision_count"] == sum(max(0, c - 1) for c in dist["bucket_counts"])
    assert dist["empty_buckets"] == sum(1 for c in dist["bucket_counts"] if c == 0)
    assert dist["max_bucket_load"] == max(dist["bucket_counts"])


@test("shows zero collisions for empty key sets across buckets")
def _():
    assert mod.measure_bucket_distribution([], 4, True) == {
        "bucket_counts": [0, 0, 0, 0],
        "max_bucket_load": 0,
        "empty_buckets": 4,
        "collision_count": 0,
    }


@test("rejects invalid inputs, negative values, and out of range bucket counts")
async def _():
    await capture_error(lambda: mod.fnv1a_32(42))
    await capture_error(lambda: mod.avalanche_mix_32(-1))
    await capture_error(lambda: mod.avalanche_mix_32(True))
    await capture_error(lambda: mod.avalanche_mix_32(0x1_0000_0000))
    await capture_error(lambda: mod.measure_bucket_distribution(["a"], 0))
