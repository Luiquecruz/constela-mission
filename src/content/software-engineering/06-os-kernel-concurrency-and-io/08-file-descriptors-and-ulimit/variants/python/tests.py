@test("reserves standard descriptors and allocates lowest unused fd slots on open and close")
async def _():
    table = mod.FileDescriptorTable(6, 16)
    assert table.stats() == {
        "soft_limit": 6,
        "hard_limit": 16,
        "open_fd_count": 3,
        "active_ofd_count": 3,
        "lowest_free_fd": 3,
    }

    fd3 = table.open("/var/log/app.log", "file")
    fd4 = table.open("tcp://10.0.0.1:5432", "socket")
    fd5 = table.open("pipe:[101]", "pipe")
    assert fd3 == 3
    assert fd4 == 4
    assert fd5 == 5
    assert table.stats()["lowest_free_fd"] is None
    await capture_error(lambda: table.open("/tmp/overflow.txt"))

    assert table.close(fd4) == {"closed_fd": 4, "underlying_released": True}
    assert table.stats()["lowest_free_fd"] == 4
    assert table.open("/tmp/reclaimed.txt") == 4


# beginner mistake: releasing the underlying open file description immediately on close when duplicate descriptors still exist
@test("shares open file descriptions across dup and releases only when final descriptor closes")
async def _():
    table = mod.FileDescriptorTable(8, 16)
    orig = table.open("/var/data/segment.sst", "file")
    copy = table.dup(orig)
    assert orig == 3
    assert copy == 4
    assert table.stats() == {
        "soft_limit": 8,
        "hard_limit": 16,
        "open_fd_count": 5,
        "active_ofd_count": 4,
        "lowest_free_fd": 5,
    }

    assert table.close(orig) == {"closed_fd": 3, "underlying_released": False}
    assert table.stats()["active_ofd_count"] == 4

    assert table.close(copy) == {"closed_fd": 4, "underlying_released": True}
    assert table.stats()["active_ofd_count"] == 3
    await capture_error(lambda: table.dup(orig))


@test("enforces dynamic soft limit adjustments without exceeding hard limit")
async def _():
    table = mod.FileDescriptorTable(4, 6)
    fd3 = table.open("/tmp/a", "file")
    assert fd3 == 3
    await capture_error(lambda: table.dup(fd3))

    table.set_soft_limit(6)
    fd4 = table.dup(fd3)
    fd5 = table.open("/tmp/b", "socket")
    assert fd4 == 4
    assert fd5 == 5
    await capture_error(lambda: table.set_soft_limit(7))

    table.set_soft_limit(3)
    assert table.stats()["lowest_free_fd"] is None
    await capture_error(lambda: table.open("/tmp/c"))
    assert table.close(fd5) == {"closed_fd": 5, "underlying_released": True}


@test("rejects invalid constructor limits, closed descriptors, and invalid paths")
async def _():
    await capture_error(lambda: mod.FileDescriptorTable(2, 10))
    await capture_error(lambda: mod.FileDescriptorTable(12, 10))
    await capture_error(lambda: mod.FileDescriptorTable(10, 70000))

    table = mod.FileDescriptorTable(5, 10)
    await capture_error(lambda: table.open("   "))
    await capture_error(lambda: table.close(99))
    await capture_error(lambda: table.dup(99))
    await capture_error(lambda: table.set_soft_limit(2))
