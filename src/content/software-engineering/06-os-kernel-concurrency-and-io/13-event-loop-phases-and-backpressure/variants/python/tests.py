@test("executes macrotask phases in libuv order and respects future timer deadlines")
def _():
    loop = mod.EventLoopEngine(
        {"max_microtasks_per_turn": 10, "high_water_mark": 1024, "low_water_mark": 256}
    )

    loop.enqueue_close("sock-close")
    loop.enqueue_check("immediate-1")
    loop.enqueue_io("sock-read")
    loop.schedule_timer("t-future", 20)
    loop.schedule_timer("t-due-b", 10)
    loop.schedule_timer("t-due-a", 5)
    loop.enqueue_microtask("p1")

    tick10 = loop.run_tick(10)
    assert tick10["tick"] == 10
    assert tick10["executed"] == [
        {"phase": "timers", "id": "t-due-a"},
        {"phase": "timers", "id": "t-due-b"},
        {"phase": "microtask", "id": "p1"},
        {"phase": "io", "id": "sock-read"},
        {"phase": "check", "id": "immediate-1"},
        {"phase": "close", "id": "sock-close"},
    ]
    assert tick10["microtasks_run"] == 1
    assert tick10["microtask_budget_hit"] is False

    tick20 = loop.run_tick(20)
    assert tick20["executed"] == [{"phase": "timers", "id": "t-future"}]


@test("caps runaway microtasks per turn to prevent starvation of subsequent macrotasks")
def _():
    loop = mod.EventLoopEngine(
        {"max_microtasks_per_turn": 2, "high_water_mark": 1024, "low_water_mark": 256}
    )

    loop.schedule_timer("heartbeat", 1)
    loop.enqueue_microtask("m1")
    loop.enqueue_microtask("m2")
    loop.enqueue_microtask("m3")
    loop.enqueue_io("net-packet")

    first = loop.run_tick(1)
    assert first["executed"] == [
        {"phase": "timers", "id": "heartbeat"},
        {"phase": "microtask", "id": "m1"},
        {"phase": "microtask", "id": "m2"},
        {"phase": "io", "id": "net-packet"},
    ]
    assert first["microtasks_run"] == 2
    assert first["microtask_budget_hit"] is True
    assert first["pending_microtasks"] == 1

    second = loop.run_tick(2)
    assert second["executed"] == [{"phase": "microtask", "id": "m3"}]
    assert second["microtask_budget_hit"] is False
    assert second["pending_microtasks"] == 0


# beginner mistake: clearing stream backpressure immediately below high water mark instead of waiting for low water mark hysteresis
@test("maintains stream backpressure hysteresis until buffer drains down to low water mark")
def _():
    loop = mod.EventLoopEngine(
        {"max_microtasks_per_turn": 5, "high_water_mark": 1000, "low_water_mark": 300}
    )

    assert loop.write_stream(600) == {"buffered_bytes": 600, "apply_backpressure": False}
    assert loop.write_stream(400) == {"buffered_bytes": 1000, "apply_backpressure": True}

    assert loop.consume_stream(400) == {
        "drained_bytes": 400,
        "buffered_bytes": 600,
        "apply_backpressure": True,
    }
    assert loop.consume_stream(300) == {
        "drained_bytes": 300,
        "buffered_bytes": 300,
        "apply_backpressure": False,
    }
    assert loop.consume_stream(500) == {
        "drained_bytes": 300,
        "buffered_bytes": 0,
        "apply_backpressure": False,
    }


@test("rejects invalid engine configuration and negative tick or empty callback inputs")
async def _():
    await capture_error(
        lambda: mod.EventLoopEngine(
            {"max_microtasks_per_turn": 0, "high_water_mark": 100, "low_water_mark": 10}
        )
    )
    await capture_error(
        lambda: mod.EventLoopEngine(
            {"max_microtasks_per_turn": 4, "high_water_mark": 100, "low_water_mark": 100}
        )
    )

    loop = mod.EventLoopEngine(
        {"max_microtasks_per_turn": 4, "high_water_mark": 100, "low_water_mark": 20}
    )
    await capture_error(lambda: loop.schedule_timer(" ", 1))
    await capture_error(lambda: loop.schedule_timer("t", -1))
    await capture_error(lambda: loop.write_stream(0))
    await capture_error(lambda: loop.consume_stream(0))
    await capture_error(lambda: loop.run_tick(-5))
