@test("reclaims short lived young allocations and promotes survivors across generations")
def _():
    gc = mod.GenerationalGc({"eden_capacity_bytes": 1024, "promotion_age": 2})
    gc.allocate("longLived", 256)
    gc.allocate("temp1", 128)
    gc.allocate("temp2", 64)
    gc.add_root("longLived")

    m1 = gc.minor_collect()
    assert m1 == {
        "reclaimed_count": 2,
        "reclaimed_bytes": 192,
        "promoted_count": 0,
        "promoted_ids": [],
        "remembered_roots_scanned": 0,
    }
    assert gc.stats()["gen1_count"] == 1

    m2 = gc.minor_collect()
    assert m2 == {
        "reclaimed_count": 0,
        "reclaimed_bytes": 0,
        "promoted_count": 1,
        "promoted_ids": ["longLived"],
        "remembered_roots_scanned": 0,
    }
    assert gc.stats()["gen2_count"] == 1
    assert gc.stats()["total_promotions"] == 1


# beginner mistake: ignoring old to young remembered set entries during a minor collection
@test("preserves young objects referenced from tenured parents via the remembered set")
def _():
    gc = mod.GenerationalGc({"eden_capacity_bytes": 1024, "promotion_age": 1})
    gc.allocate("oldCache", 512)
    gc.add_root("oldCache")
    assert gc.minor_collect()["promoted_ids"] == ["oldCache"]

    gc.allocate("freshChild", 64)
    gc.add_reference("oldCache", "freshChild")
    assert gc.stats()["remembered_set_size"] == 1

    minor = gc.minor_collect()
    assert minor["remembered_roots_scanned"] == 1
    assert minor["reclaimed_count"] == 0
    assert minor["promoted_ids"] == ["freshChild"]
    assert gc.stats()["remembered_set_size"] == 0


@test("leaves unreachable tenured garbage until a major collection runs")
def _():
    gc = mod.GenerationalGc({"eden_capacity_bytes": 1024, "promotion_age": 1})
    gc.allocate("tenuredDead", 300)
    gc.allocate("tenuredLive", 200)
    gc.add_root("tenuredDead")
    gc.add_root("tenuredLive")
    gc.minor_collect()

    gc.remove_root("tenuredDead")
    minor_after = gc.minor_collect()
    assert minor_after["reclaimed_count"] == 0
    assert gc.stats()["gen2_count"] == 2

    major = gc.major_collect()
    assert major == {
        "reclaimed_count": 1,
        "reclaimed_bytes": 300,
        "live_count": 1,
        "live_bytes": 200,
    }
    assert gc.stats()["gen2_count"] == 1


@test("rejects invalid promotion age, capacity bounds, and unknown object references")
async def _():
    await capture_error(lambda: mod.GenerationalGc({"eden_capacity_bytes": 0, "promotion_age": 2}))
    await capture_error(lambda: mod.GenerationalGc({"eden_capacity_bytes": 512, "promotion_age": 0}))
    await capture_error(lambda: mod.GenerationalGc({"eden_capacity_bytes": 512, "promotion_age": 11}))

    gc = mod.GenerationalGc({"eden_capacity_bytes": 128, "promotion_age": 2})
    await capture_error(lambda: gc.allocate("oversized", 256))
    await capture_error(lambda: gc.add_reference("missing", "alsoMissing"))
