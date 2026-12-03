@test("detects quadratic collision flooding on unseeded anagram keys")
def _():
    anagrams = ["abc", "acb", "bac", "bca", "cab", "cba"]
    assert mod.simulate_hash_flood(anagrams, {"bucket_count": 16, "seed": None, "max_bucket_threshold": 2}) == {
        "total_comparisons": 15,
        "max_bucket_depth": 6,
        "degraded_buckets": 1,
        "quadratic_risk": True,
    }


# beginner mistake: checking seed truthiness instead of null, letting seed 0 fall back to unseeded hashing
@test("disperses crafted anagrams even when random seed equals zero")
def _():
    assert mod.seeded_hash_32("hello", 0) == 2290972270
    assert mod.seeded_hash_32("hello", 42) == 3982269189

    anagrams = ["abc", "acb", "bac", "bca", "cab", "cba"]
    assert mod.simulate_hash_flood(anagrams, {"bucket_count": 16, "seed": 0, "max_bucket_threshold": 2}) == {
        "total_comparisons": 0,
        "max_bucket_depth": 1,
        "degraded_buckets": 0,
        "quadratic_risk": False,
    }


@test("deduplicates repeated identical keys without inflating bucket chains")
def _():
    summary = mod.simulate_hash_flood(
        ["abc", "acb", "abc", "abc"],
        {"bucket_count": 16, "seed": None, "max_bucket_threshold": 2},
    )
    assert summary == {
        "total_comparisons": 3,
        "max_bucket_depth": 2,
        "degraded_buckets": 0,
        "quadratic_risk": False,
    }


@test("rejects invalid seeds, thresholds, bucket counts, and sparse inputs")
async def _():
    await capture_error(lambda: mod.seeded_hash_32("k", -1))
    await capture_error(lambda: mod.seeded_hash_32("k", True))
    await capture_error(lambda: mod.seeded_hash_32("k", 0x1_0000_0000))
    await capture_error(lambda: mod.simulate_hash_flood(["a"], {"bucket_count": 0, "seed": 1, "max_bucket_threshold": 2}))
    await capture_error(lambda: mod.simulate_hash_flood(["a"], {"bucket_count": 4, "seed": 1, "max_bucket_threshold": 0}))
