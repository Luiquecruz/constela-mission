# beginner mistake: appending duplicate keys on set instead of updating the existing entry in place
@test("updates existing keys in place without growing size or duplicating entries")
def _():
    table = mod.ChainingHashTable(1)
    assert table.set("alpha", "v1") == 0
    assert table.set("beta", "b1") == 1
    assert table.set("alpha", "v2") == 1
    assert table.set("beta", "b2") == 2

    assert table.get("alpha") == {"found": True, "value": "v2", "comparisons": 1}
    assert table.get("beta") == {"found": True, "value": "b2", "comparisons": 2}
    assert table.stats() == {
        "size": 2,
        "bucket_count": 1,
        "load_factor": 2.0,
        "max_chain_length": 2,
        "non_empty_buckets": 1,
    }


@test("deletes keys cleanly and tracks missing lookup comparisons")
def _():
    table = mod.ChainingHashTable(1)
    table.set("k1", "1")
    table.set("k2", "2")
    table.set("k3", "3")

    assert table.get("missing") == {"found": False, "value": None, "comparisons": 3}
    assert table.delete("k2") is True
    assert table.delete("k2") is False
    assert table.get("k3") == {"found": True, "value": "3", "comparisons": 2}
    assert table.stats()["size"] == 2


@test("distributes entries across multiple buckets and reports load metrics")
def _():
    table = mod.ChainingHashTable(8)
    for i in range(6):
        table.set(f"item-{i}", f"val-{i}")
    s = table.stats()
    assert s["size"] == 6
    assert s["bucket_count"] == 8
    assert s["load_factor"] == approx(0.75, abs=1e-9, rel=0)
    assert s["non_empty_buckets"] >= 1
    assert s["max_chain_length"] >= 1


@test("rejects invalid bucket counts and non string keys or values")
async def _():
    await capture_error(lambda: mod.ChainingHashTable(0))
    await capture_error(lambda: mod.ChainingHashTable(100_001))
    await capture_error(lambda: mod.ChainingHashTable(True))
    table = mod.ChainingHashTable(4)
    await capture_error(lambda: table.set(123, "ok"))
    await capture_error(lambda: table.set("ok", 123))
    await capture_error(lambda: table.get(None))
