import math


@test("guarantees zero false negatives for every inserted key")
def _():
    params = mod.optimal_bloom_params(200, 0.01)
    bf = mod.BloomFilter(params["bit_count"], params["hash_count"])
    assert bf.fill_ratio() == approx(0.0, abs=1e-9, rel=0)
    assert bf.estimated_false_positive_rate() == approx(0.0, abs=1e-9, rel=0)

    for i in range(100):
        bf.add(f"session:{i}")
    for i in range(100):
        assert bf.might_contain(f"session:{i}") is True
    assert bf.fill_ratio() > 0.0
    assert bf.fill_ratio() < 0.6


# beginner mistake: returning true when any single hash bit matches instead of requiring all hash bits
@test("requires all hash probe bits to match before reporting possible presence")
def _():
    bf = mod.BloomFilter(64, 4)
    bf.add("user:1")
    bf.add("user:2")
    bf.add("user:3")

    assert bf.might_contain("user:1") is True
    assert bf.might_contain("probe:3") is False


@test("computes optimal sizing parameters and false positive estimates")
def _():
    assert mod.optimal_bloom_params(1000, 0.01) == {"bit_count": 9586, "hash_count": 7}

    bf = mod.BloomFilter(1000, 7)
    for i in range(100):
        bf.add(f"k:{i}")
    expected_fp = (1.0 - math.exp((-7 * 100) / 1000)) ** 7
    assert bf.estimated_false_positive_rate() == approx(expected_fp, abs=1e-9, rel=0)


@test("rejects invalid bit sizes, hash counts, target rates, and non string keys")
async def _():
    await capture_error(lambda: mod.BloomFilter(4, 3))
    await capture_error(lambda: mod.BloomFilter(64, 0))
    await capture_error(lambda: mod.BloomFilter(64, 17))
    await capture_error(lambda: mod.BloomFilter(True, 3))
    await capture_error(lambda: mod.optimal_bloom_params(0, 0.01))
    await capture_error(lambda: mod.optimal_bloom_params(100, 1.0))
    bf = mod.BloomFilter(64, 3)
    await capture_error(lambda: bf.add(123))
    await capture_error(lambda: bf.might_contain(None))
