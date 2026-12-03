@test("reclaims objects immediately when their reference count reaches zero")
def _():
    heap = mod.RefCountHeap()
    heap.allocate("req", 120)
    heap.allocate("buf", 256)
    heap.add_edge("req", "buf")

    assert heap.release_root("buf") == 0
    assert heap.stats()["live_count"] == 2

    assert heap.remove_edge("req", "buf") == 1
    assert heap.stats()["live_count"] == 1
    assert heap.stats()["live_bytes"] == 120


# beginner mistake: forgetting to decrement outgoing child counts when an object is reclaimed
@test("cascades reclamation through outgoing children when a parent dies")
def _():
    heap = mod.RefCountHeap()
    heap.allocate("root", 64)
    heap.allocate("child", 128)
    heap.allocate("grandchild", 256)

    heap.add_edge("root", "child")
    heap.add_edge("child", "grandchild")
    assert heap.release_root("child") == 0
    assert heap.release_root("grandchild") == 0

    assert heap.release_root("root") == 3
    assert heap.stats() == {
        "live_count": 0,
        "reclaimed_count": 3,
        "live_bytes": 0,
        "leaked_cycle_ids": [],
        "leaked_bytes": 0,
    }


@test("retains unreachable circular graphs and reports them as leaked cycles")
def _():
    heap = mod.RefCountHeap()
    heap.allocate("nodeB", 200)
    heap.allocate("nodeA", 100)
    heap.allocate("active", 50)

    heap.add_edge("nodeA", "nodeB")
    heap.add_edge("nodeB", "nodeA")

    assert heap.release_root("nodeA") == 0
    assert heap.release_root("nodeB") == 0

    assert heap.detect_leaked_cycles() == ["nodeA", "nodeB"]
    assert heap.stats() == {
        "live_count": 3,
        "reclaimed_count": 0,
        "live_bytes": 350,
        "leaked_cycle_ids": ["nodeA", "nodeB"],
        "leaked_bytes": 300,
    }


@test("rejects duplicate object ids, unknown references, and double root release")
async def _():
    heap = mod.RefCountHeap()
    heap.allocate("a", 32)
    await capture_error(lambda: heap.allocate("a", 32))
    await capture_error(lambda: heap.allocate("bad", 0))
    await capture_error(lambda: heap.add_edge("a", "missing"))
    await capture_error(lambda: heap.remove_edge("a", "a"))

    heap.allocate("b", 16)
    heap.add_edge("a", "b")
    heap.release_root("b")
    await capture_error(lambda: heap.release_root("b"))
