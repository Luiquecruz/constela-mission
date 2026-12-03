@test("transitions from invalid to exclusive and silently upgrades to modified")
def _():
    report = mod.simulate_mesi(2, [{"core": 0, "op": "read"}, {"core": 0, "op": "write"}])
    assert report == {
        "states": ["M", "I"],
        "invalidations": 0,
        "writebacks": 0,
        "bus_transactions": 1,
    }


@test("downgrades exclusive lines to shared when another core reads")
def _():
    report = mod.simulate_mesi(3, [{"core": 0, "op": "read"}, {"core": 1, "op": "read"}])
    assert report == {
        "states": ["S", "S", "I"],
        "invalidations": 0,
        "writebacks": 0,
        "bus_transactions": 2,
    }


@test("flushes modified data before sharing on a remote read")
def _():
    report = mod.simulate_mesi(2, [{"core": 0, "op": "write"}, {"core": 1, "op": "read"}])
    assert report == {
        "states": ["S", "S"],
        "invalidations": 0,
        "writebacks": 1,
        "bus_transactions": 2,
    }


# beginner mistake: forgetting to invalidate every other Shared core on a write upgrade (leaving stale S copies)
@test("invalidates all other sharers on a write upgrade")
def _():
    report = mod.simulate_mesi(
        3,
        [
            {"core": 0, "op": "read"},
            {"core": 1, "op": "read"},
            {"core": 2, "op": "read"},
            {"core": 1, "op": "write"},
        ],
    )
    assert report == {
        "states": ["I", "M", "I"],
        "invalidations": 2,
        "writebacks": 0,
        "bus_transactions": 4,
    }


@test("rejects out-of-range cores and unknown memory operations")
async def _():
    await capture_error(lambda: mod.simulate_mesi(0, []))
    await capture_error(lambda: mod.simulate_mesi(2, [{"core": 2, "op": "read"}]))
    await capture_error(lambda: mod.simulate_mesi(2, [{"core": 0, "op": "flush"}]))
    await capture_error(lambda: mod.simulate_mesi(2, [{"core": 0, "op": []}]))
    await capture_error(lambda: mod.simulate_mesi(True, []))
