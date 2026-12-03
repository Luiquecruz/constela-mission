@test("preserves objects reachable from roots and reclaims unreachable islands")
def _():
    gc = mod.MarkSweepCollector()
    gc.allocate("rootObj", 100)
    gc.allocate("child", 200)
    gc.allocate("deadLeaf", 50)

    gc.add_root("rootObj")
    gc.add_reference("rootObj", "child")

    res = gc.collect()
    assert res == {
        "marked_count": 2,
        "swept_count": 1,
        "reclaimed_bytes": 50,
        "live_bytes": 300,
        "reclaimed_ids": ["deadLeaf"],
    }
    assert gc.live_ids() == ["child", "rootObj"]


# beginner mistake: traversing cyclic graphs without checking the visited mark set before pushing neighbors
@test("collects unreachable reference cycles without looping infinitely")
def _():
    gc = mod.MarkSweepCollector()
    gc.allocate("anchor", 64)
    gc.allocate("cycB", 128)
    gc.allocate("cycA", 256)

    gc.add_root("anchor")
    gc.add_reference("anchor", "cycA")
    gc.add_reference("cycA", "cycB")
    gc.add_reference("cycB", "cycA")
    gc.add_reference("cycB", "cycB")

    assert gc.collect()["swept_count"] == 0

    gc.remove_reference("anchor", "cycA")
    sweep = gc.collect()
    assert sweep == {
        "marked_count": 1,
        "swept_count": 2,
        "reclaimed_bytes": 384,
        "live_bytes": 64,
        "reclaimed_ids": ["cycA", "cycB"],
    }


@test("clears mark bits between cycles so newly unrooted objects are swept")
def _():
    gc = mod.MarkSweepCollector()
    gc.allocate("session", 500)
    gc.add_root("session")

    assert gc.collect()["marked_count"] == 1
    gc.remove_root("session")

    second = gc.collect()
    assert second == {
        "marked_count": 0,
        "swept_count": 1,
        "reclaimed_bytes": 500,
        "live_bytes": 0,
        "reclaimed_ids": ["session"],
    }
    assert gc.live_ids() == []


@test("rejects invalid object sizes, duplicate allocations, and unknown identifiers")
async def _():
    gc = mod.MarkSweepCollector()
    gc.allocate("x", 16)
    await capture_error(lambda: gc.allocate("x", 16))
    await capture_error(lambda: gc.allocate("bad", 0))
    await capture_error(lambda: gc.add_root("missing"))
    await capture_error(lambda: gc.add_reference("x", "missing"))
