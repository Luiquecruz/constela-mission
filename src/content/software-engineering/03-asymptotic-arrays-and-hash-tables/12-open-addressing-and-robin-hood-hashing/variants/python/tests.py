# beginner mistake: clearing deleted slots back to EMPTY instead of tombstones, breaking later probe lookups
@test("preserves lookup chains across deletions with tombstones")
def _():
    table = mod.OpenAddressingTable(5, "linear", lambda _k: 1)
    assert table.insert("k1", "v1") == {"probes": 1, "swaps": 0}
    assert table.insert("k2", "v2") == {"probes": 2, "swaps": 0}
    assert table.insert("k3", "v3") == {"probes": 3, "swaps": 0}

    assert table.delete("k2") is True
    assert table.delete("k2") is False
    assert table.get("k3") == {"found": True, "value": "v3", "probes": 3}

    assert table.insert("k4", "v4")["probes"] >= 2
    assert table.get("k4")["found"] is True
    assert table.stats()["tombstones"] == 0
    assert table.stats()["size"] == 3


@test("balances probe distances and terminates misses early under robin hood hashing")
def _():
    hashes = {"a": 0, "b": 1, "c": 0, "missing": 0}
    table = mod.OpenAddressingTable(5, "robin-hood", lambda k: hashes.get(k, 0))

    assert table.insert("a", "1") == {"probes": 1, "swaps": 0}
    assert table.insert("b", "2") == {"probes": 1, "swaps": 0}
    assert table.insert("c", "3") == {"probes": 3, "swaps": 1}

    assert table.stats()["max_probe_distance"] == 1
    assert table.get("b") == {"found": True, "value": "2", "probes": 2}
    assert table.get("c") == {"found": True, "value": "3", "probes": 2}
    assert table.get("missing") == {"found": False, "value": None, "probes": 3}


@test("updates existing keys in place without exceeding table capacity")
def _():
    table = mod.OpenAddressingTable(2, "linear", lambda _k: 0)
    table.insert("x", "1")
    table.insert("y", "2")
    assert table.insert("y", "20") == {"probes": 2, "swaps": 0}
    assert table.get("y") == {"found": True, "value": "20", "probes": 2}


@test("rejects invalid capacities, strategies, and key types")
async def _():
    await capture_error(lambda: mod.OpenAddressingTable(0))
    await capture_error(lambda: mod.OpenAddressingTable(100_001))
    await capture_error(lambda: mod.OpenAddressingTable(True))
    await capture_error(lambda: mod.OpenAddressingTable(4, "quadratic"))
    table = mod.OpenAddressingTable(2, "linear", lambda _k: 0)
    table.insert("x", "1")
    table.insert("y", "2")
    await capture_error(lambda: table.insert("z", "3"))
    await capture_error(lambda: table.insert(123, "v"))


@test("keeps robin hood lookups accurate after reusing tombstone slots")
def _():
    hashes = {"a": 0, "b": 0, "c": 0, "d": 1}
    table = mod.OpenAddressingTable(5, "robin-hood", lambda k: hashes.get(k, 0))
    table.insert("a", "1")
    table.insert("b", "2")
    table.insert("c", "3")
    assert table.delete("b") is True
    table.insert("d", "4")

    assert table.get("c") == {"found": True, "value": "3", "probes": 3}
    assert table.insert("c", "30")["probes"] == 3
    assert table.get("c") == {"found": True, "value": "30", "probes": 3}
    assert table.stats()["size"] == 3
