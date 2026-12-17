@test("allocates aligned blocks and reports internal and external fragmentation")
def _():
    heap = mod.HeapAllocator(128, 16, "first-fit")
    a = heap.malloc(19)
    b = heap.malloc(16)
    c = heap.malloc(48)
    d = heap.malloc(32)

    assert a == {"allocated": True, "block_id": 1, "offset": 0, "allocated_size": 32, "internal_waste": 13}
    assert d["offset"] == 96
    assert heap.stats()["external_fragmentation_ratio"] == approx(0.0, abs=1e-9, rel=0)

    heap.free(a["block_id"])
    heap.free(c["block_id"])
    st = heap.stats()
    assert st["used_bytes"] == 48
    assert st["free_bytes"] == 80
    assert st["free_block_count"] == 2
    assert st["largest_free_block"] == 48
    assert st["internal_fragmentation_bytes"] == 0
    assert st["external_fragmentation_ratio"] == approx(1.0 - 48.0 / 80.0, abs=1e-9, rel=0)

    assert heap.malloc(64) == {
        "allocated": False,
        "block_id": None,
        "offset": None,
        "allocated_size": 0,
        "internal_waste": 0,
    }


# beginner mistake: only coalescing one neighbor or skipping coalescing on free, leaving contiguous free memory fragmented
@test("coalesces left and right neighboring free blocks on release")
def _():
    heap = mod.HeapAllocator(96, 16, "first-fit")
    a = heap.malloc(32)
    b = heap.malloc(32)
    c = heap.malloc(32)

    heap.free(a["block_id"])
    heap.free(c["block_id"])
    assert heap.stats()["free_block_count"] == 2

    heap.free(b["block_id"])
    st = heap.stats()
    assert st["free_block_count"] == 1
    assert st["largest_free_block"] == 96
    assert st["external_fragmentation_ratio"] == approx(0.0, abs=1e-9, rel=0)

    full = heap.malloc(96)
    assert full == {"allocated": True, "block_id": 4, "offset": 0, "allocated_size": 96, "internal_waste": 0}


@test("chooses tighter gaps under best fit than first fit")
def _():
    heap = mod.HeapAllocator(160, 16, "best-fit")
    b1 = heap.malloc(64)
    p1 = heap.malloc(16)
    b2 = heap.malloc(32)
    p2 = heap.malloc(48)

    heap.free(b1["block_id"])
    heap.free(b2["block_id"])

    tiny = heap.malloc(20)
    assert tiny["offset"] == 80

    medium = heap.malloc(64)
    assert medium == {"allocated": True, "block_id": 6, "offset": 0, "allocated_size": 64, "internal_waste": 0}
    assert p1["allocated"] and p2["allocated"]


@test("rejects double release, invalid sizes, and unknown strategies")
async def _():
    await capture_error(lambda: mod.HeapAllocator(100, 16, "first-fit"))
    await capture_error(lambda: mod.HeapAllocator(64, 12, "first-fit"))
    await capture_error(lambda: mod.HeapAllocator(64, 16, "worst-fit"))

    heap = mod.HeapAllocator(64, 16, "first-fit")
    await capture_error(lambda: heap.malloc(0))
    blk = heap.malloc(16)
    heap.free(blk["block_id"])
    await capture_error(lambda: heap.free(blk["block_id"]))
