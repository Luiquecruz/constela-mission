@test("aligns fields to natural boundaries and computes internal padding")
def _():
    report = mod.layout_struct([
        {"name": "flag", "size": 1, "align": 1},
        {"name": "count", "size": 8, "align": 8},
        {"name": "tag", "size": 4, "align": 4},
    ])
    assert report["fields"] == [
        {"name": "flag", "offset": 0, "size": 1, "cache_line": 0},
        {"name": "count", "offset": 8, "size": 8, "cache_line": 0},
        {"name": "tag", "offset": 16, "size": 4, "cache_line": 0},
    ]
    assert report["struct_align"] == 8
    assert report["total_size"] == 24
    assert report["padding_bytes"] == 11


@test("adds tail padding so total size is a multiple of struct alignment")
def _():
    report = mod.layout_struct([
        {"name": "id", "size": 8, "align": 8},
        {"name": "active", "size": 1, "align": 1},
    ])
    assert report["total_size"] == 16
    assert report["struct_align"] == 8
    assert report["padding_bytes"] == 7


# beginner mistake: packing concurrently written counters without cache-line isolation leaves them on cache line 0
@test("places isolated hot counters on distinct cache lines")
def _():
    report = mod.layout_struct(
        [
            {"name": "workerA", "size": 8, "align": 8, "isolate_line": True},
            {"name": "workerB", "size": 8, "align": 8, "isolate_line": True},
        ],
        64,
    )
    assert report["fields"] == [
        {"name": "workerA", "offset": 0, "size": 8, "cache_line": 0},
        {"name": "workerB", "offset": 64, "size": 8, "cache_line": 1},
    ]
    assert report["struct_align"] == 64
    assert report["total_size"] == 128
    assert report["padding_bytes"] == 112


@test("reduces wasted padding when fields are ordered largest first")
def _():
    unsorted = mod.layout_struct([
        {"name": "a", "size": 1, "align": 1},
        {"name": "b", "size": 8, "align": 8},
        {"name": "c", "size": 1, "align": 1},
    ])
    ordered = mod.layout_struct([
        {"name": "b", "size": 8, "align": 8},
        {"name": "a", "size": 1, "align": 1},
        {"name": "c", "size": 1, "align": 1},
    ])
    assert unsorted["total_size"] == 24
    assert ordered["total_size"] == 16
    assert ordered["padding_bytes"] < unsorted["padding_bytes"]


@test("rejects invalid alignments, duplicate names, and empty structs")
async def _():
    await capture_error(lambda: mod.layout_struct([]))
    await capture_error(lambda: mod.layout_struct([{"name": "x", "size": 4, "align": 3}]))
    await capture_error(lambda: mod.layout_struct([{"name": "x", "size": 4, "align": 4}, {"name": "x", "size": 4, "align": 4}]))
    await capture_error(lambda: mod.layout_struct([{"name": "x", "size": 4, "align": 4}], 48))
    await capture_error(lambda: mod.layout_struct([{"name": "x", "size": True, "align": 4}]))
