@test("maps byte addresses to cache line indices")
def _():
    assert mod.cache_line_index(0) == 0
    assert mod.cache_line_index(63) == 0
    assert mod.cache_line_index(64) == 1
    assert mod.cache_line_index(192) == 3
    assert mod.cache_line_index(256, 128) == 2


@test("coalesces sequential accesses within the same cache line")
def _():
    result = mod.count_line_transfers([0, 4, 8, 60, 64, 68])
    assert result == {"total_accesses": 6, "line_transfers": 2, "coalesced_hits": 4}
    assert mod.count_line_transfers([]) == {"total_accesses": 0, "line_transfers": 0, "coalesced_hits": 0}


@test("counts a new line transfer on strided jumps across boundaries")
def _():
    result = mod.count_line_transfers([0, 64, 128, 0])
    assert result == {"total_accesses": 4, "line_transfers": 4, "coalesced_hits": 0}


# beginner mistake: checking only start alignment instead of testing whether start + length - 1 crosses a boundary
@test("detects when an unaligned object straddles two cache lines")
def _():
    assert mod.measure_span_lines(60, 8) == 2
    assert mod.measure_span_lines(48, 16) == 1
    assert mod.measure_span_lines(64, 0) == 0


@test("rejects invalid line sizes and negative addresses")
async def _():
    await capture_error(lambda: mod.cache_line_index(-1))
    await capture_error(lambda: mod.cache_line_index(64, 48))
    await capture_error(lambda: mod.measure_span_lines(10, -4))
    await capture_error(lambda: mod.cache_line_index(True))
