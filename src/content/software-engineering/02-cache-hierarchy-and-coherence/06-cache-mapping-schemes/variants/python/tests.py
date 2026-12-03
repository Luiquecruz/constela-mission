@test("splits addresses into tag, set index, and block offset")
def _():
    config = {"cache_size_bytes": 512, "line_size_bytes": 64, "ways": 2}
    assert mod.decode_cache_address(0, config) == {"tag": 0, "set_index": 0, "offset": 0, "set_count": 4}
    assert mod.decode_cache_address(64 + 13, config) == {"tag": 0, "set_index": 1, "offset": 13, "set_count": 4}
    assert mod.decode_cache_address(256 + 64 + 5, config) == {"tag": 1, "set_index": 1, "offset": 5, "set_count": 4}


@test("reduces set index to zero for a fully associative cache")
def _():
    config = {"cache_size_bytes": 256, "line_size_bytes": 64, "ways": 4}
    assert mod.decode_cache_address(0, config) == {"tag": 0, "set_index": 0, "offset": 0, "set_count": 1}
    assert mod.decode_cache_address(1024 + 19, config) == {"tag": 16, "set_index": 0, "offset": 19, "set_count": 1}


@test("identifies set conflicts when distinct tags exceed associativity")
def _():
    config = {"cache_size_bytes": 512, "line_size_bytes": 64, "ways": 2}
    report = mod.detect_set_conflicts([0, 256, 512, 64, 320], config)
    assert report == {"max_occupancy": 3, "conflicting_sets": [0]}


# beginner mistake: counting total accesses per set instead of distinct tags, falsely flagging repeated hits as conflicts
@test("ignores duplicate accesses to the same tag when counting conflicts")
def _():
    config = {"cache_size_bytes": 512, "line_size_bytes": 64, "ways": 2}
    report = mod.detect_set_conflicts([0, 4, 8, 256, 260, 0, 264], config)
    assert report == {"max_occupancy": 2, "conflicting_sets": []}
    assert mod.detect_set_conflicts([], config) == {"max_occupancy": 0, "conflicting_sets": []}


@test("rejects non-power-of-two geometry and negative addresses")
async def _():
    valid = {"cache_size_bytes": 512, "line_size_bytes": 64, "ways": 2}
    await capture_error(lambda: mod.decode_cache_address(-1, valid))
    await capture_error(lambda: mod.decode_cache_address(0, {"cache_size_bytes": 384, "line_size_bytes": 64, "ways": 2}))
    await capture_error(lambda: mod.decode_cache_address(0, {"cache_size_bytes": 128, "line_size_bytes": 64, "ways": 4}))
    await capture_error(lambda: mod.decode_cache_address(True, valid))
