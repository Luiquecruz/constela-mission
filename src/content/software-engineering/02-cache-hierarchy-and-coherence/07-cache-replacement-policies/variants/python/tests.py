@test("records cold misses until the set fills without evictions")
def _():
    assert mod.simulate_set_replacement([1, 2, 3], 4, "lru") == {
        "hits": 0,
        "misses": 3,
        "evictions": 0,
        "resident_tags": [1, 2, 3],
    }
    assert mod.simulate_set_replacement([], 2, "fifo") == {
        "hits": 0,
        "misses": 0,
        "evictions": 0,
        "resident_tags": [],
    }


@test("evicts the oldest inserted line under first-in first-out")
def _():
    assert mod.simulate_set_replacement([1, 2, 3], 2, "fifo") == {
        "hits": 0,
        "misses": 3,
        "evictions": 1,
        "resident_tags": [2, 3],
    }


# beginner mistake: leaving recency unchanged on LRU hits, causing recently used tags to be evicted like FIFO
@test("refreshes recency on hits under least-recently-used")
def _():
    assert mod.simulate_set_replacement([10, 20, 10, 30], 2, "lru") == {
        "hits": 1,
        "misses": 3,
        "evictions": 1,
        "resident_tags": [10, 30],
    }


@test("preserves insertion order on hits under first-in first-out")
def _():
    assert mod.simulate_set_replacement([10, 20, 10, 30], 2, "fifo") == {
        "hits": 1,
        "misses": 3,
        "evictions": 1,
        "resident_tags": [20, 30],
    }


@test("rejects unknown policies and invalid way counts")
async def _():
    await capture_error(lambda: mod.simulate_set_replacement([1], 0, "lru"))
    await capture_error(lambda: mod.simulate_set_replacement([1], 2, "lfu"))
    await capture_error(lambda: mod.simulate_set_replacement([1], 2, []))
    await capture_error(lambda: mod.simulate_set_replacement([-1], 2, "lru"))
