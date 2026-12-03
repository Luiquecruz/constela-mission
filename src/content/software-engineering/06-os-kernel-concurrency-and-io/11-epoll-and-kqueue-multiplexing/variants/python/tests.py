@test("keeps level triggered descriptors ready across waits until fully drained")
def _():
    ep = mod.EpollSimulator()
    ep.register(10, "level")
    ep.register(4, "level")
    ep.push_data(10, 500)
    ep.push_data(4, 200)

    assert ep.wait(10) == [
        {"fd": 4, "unread_bytes": 200, "trigger_mode": "level"},
        {"fd": 10, "unread_bytes": 500, "trigger_mode": "level"},
    ]

    assert ep.read(4, 120) == {"drained_bytes": 120, "remaining_bytes": 80}
    assert ep.read(10, 500) == {"drained_bytes": 500, "remaining_bytes": 0}

    assert ep.wait(10) == [{"fd": 4, "unread_bytes": 80, "trigger_mode": "level"}]
    assert ep.read(4, 100) == {"drained_bytes": 80, "remaining_bytes": 0}
    assert ep.wait(10) == []


# beginner mistake: expecting edge triggered mode to fire again on partial reads without new incoming data
@test("disarms edge triggered descriptors on wait even after partial reads until new data arrives")
def _():
    ep = mod.EpollSimulator()
    ep.register(7, "edge")
    ep.push_data(7, 300)

    assert ep.wait(4) == [{"fd": 7, "unread_bytes": 300, "trigger_mode": "edge"}]
    assert ep.read(7, 100) == {"drained_bytes": 100, "remaining_bytes": 200}

    assert ep.wait(4) == []
    assert ep.stats()["ready_count"] == 0

    ep.push_data(7, 50)
    assert ep.wait(4) == [{"fd": 7, "unread_bytes": 250, "trigger_mode": "edge"}]
    assert ep.read(7, 500) == {"drained_bytes": 250, "remaining_bytes": 0}


@test("caps events by max events per wait while keeping overflow edges armed and tracking scan savings")
def _():
    ep = mod.EpollSimulator()
    for fd in range(100, 150):
        ep.register(fd, "edge")
    ep.push_data(101, 64)
    ep.push_data(110, 128)
    ep.push_data(120, 256)

    batch1 = ep.wait(2)
    assert batch1 == [
        {"fd": 101, "unread_bytes": 64, "trigger_mode": "edge"},
        {"fd": 110, "unread_bytes": 128, "trigger_mode": "edge"},
    ]
    assert ep.stats()["ready_count"] == 1

    batch2 = ep.wait(2)
    assert batch2 == [{"fd": 120, "unread_bytes": 256, "trigger_mode": "edge"}]

    st = ep.stats()
    assert st["registered_count"] == 50
    assert st["total_ready_scans"] == 3
    assert st["total_poll_equivalent_scans"] == 100


@test("validates descriptor registration, bounds, and unregister cleanup")
async def _():
    ep = mod.EpollSimulator()
    await capture_error(lambda: ep.register(-1, "level"))
    ep.register(3, "level")
    await capture_error(lambda: ep.register(3, "edge"))
    await capture_error(lambda: ep.push_data(3, 0))
    await capture_error(lambda: ep.read(3, 0))
    await capture_error(lambda: ep.wait(0))

    ep.unregister(3)
    await capture_error(lambda: ep.unregister(3))
    await capture_error(lambda: ep.push_data(3, 10))
