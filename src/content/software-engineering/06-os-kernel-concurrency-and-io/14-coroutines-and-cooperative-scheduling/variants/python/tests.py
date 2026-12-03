@test("multiplexes cooperative tasks across yield slices and async io suspensions")
def _():
    sched = mod.CooperativeScheduler({"hog_warning_steps": 10})
    sched.spawn(
        "req-io",
        [
            {"type": "COMPUTE", "steps": 1},
            {"type": "AWAIT_IO", "wait_ticks": 3},
            {"type": "COMPUTE", "steps": 1},
        ],
    )
    sched.spawn(
        "fast-yield",
        [
            {"type": "COMPUTE", "steps": 2},
            {"type": "YIELD"},
            {"type": "COMPUTE", "steps": 2},
        ],
    )
    sched.spawn("fast-sync", [{"type": "COMPUTE", "steps": 1}])

    summary = sched.run_until_complete(100)
    assert summary == {
        "ticks_elapsed": 4,
        "total_compute_steps": 7,
        "yield_count": 1,
        "io_suspensions": 1,
        "completed_order": ["fast-sync", "fast-yield", "req-io"],
        "hogging_tasks": [],
        "max_continuous_compute_steps": 2,
    }


# beginner mistake: assuming back to back compute steps yield automatically without an explicit yield or async wait
@test("detects cpu hogging when consecutive compute operations exceed budget without yielding")
def _():
    sched = mod.CooperativeScheduler({"hog_warning_steps": 5})
    sched.spawn(
        "cpu-hog",
        [
            {"type": "COMPUTE", "steps": 4},
            {"type": "COMPUTE", "steps": 3},
        ],
    )
    sched.spawn(
        "good-peer",
        [
            {"type": "COMPUTE", "steps": 4},
            {"type": "YIELD"},
            {"type": "COMPUTE", "steps": 4},
        ],
    )

    summary = sched.run_until_complete(50)
    assert summary["hogging_tasks"] == ["cpu-hog"]
    assert summary["max_continuous_compute_steps"] == 7
    assert summary["completed_order"] == ["cpu-hog", "good-peer"]
    assert summary["yield_count"] == 1


@test("completes trailing io suspension only after its wait ticks elapse")
def _():
    sched = mod.CooperativeScheduler({"hog_warning_steps": 10})
    sched.spawn(
        "tail-io",
        [
            {"type": "COMPUTE", "steps": 1},
            {"type": "AWAIT_IO", "wait_ticks": 4},
        ],
    )
    sched.spawn("immediate", [{"type": "COMPUTE", "steps": 1}])

    summary = sched.run_until_complete(20)
    assert summary["ticks_elapsed"] == 5
    assert summary["completed_order"] == ["immediate", "tail-io"]
    assert summary["io_suspensions"] == 1


@test("rejects invalid scheduler configuration, duplicate tasks, invalid ops, and max tick overflow")
async def _():
    await capture_error(lambda: mod.CooperativeScheduler({"hog_warning_steps": 0}))

    sched = mod.CooperativeScheduler({"hog_warning_steps": 5})
    await capture_error(lambda: sched.spawn("  ", [{"type": "YIELD"}]))
    await capture_error(lambda: sched.spawn("a", []))
    await capture_error(lambda: sched.spawn("b", [{"type": "COMPUTE", "steps": 0}]))
    sched.spawn("slow", [{"type": "AWAIT_IO", "wait_ticks": 10}])
    await capture_error(lambda: sched.spawn("slow", [{"type": "YIELD"}]))
    await capture_error(lambda: sched.run_until_complete(5))
