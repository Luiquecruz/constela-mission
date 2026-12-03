@test("enforces mutual exclusion and fifo waiter handoff on mutex unlock")
def _():
    m = mod.Mutex()
    assert m.lock("t1") == "acquired"
    assert m.try_lock("t2") is False
    assert m.lock("t2") == "queued"
    assert m.lock("t3") == "queued"
    assert m.state() == {"owner": "t1", "waiters": ["t2", "t3"]}

    assert m.unlock("t1") == "t2"
    assert m.state() == {"owner": "t2", "waiters": ["t3"]}
    assert m.unlock("t2") == "t3"
    assert m.unlock("t3") is None
    assert m.state() == {"owner": None, "waiters": []}


# beginner mistake: allowing a non owner thread to unlock a mutex or failing to hand off to the first fifo waiter
@test("rejects unlock calls from threads that do not own the mutex")
async def _():
    m = mod.Mutex()
    m.lock("owner")
    m.lock("waiter")

    await capture_error(lambda: m.unlock("intruder"))
    await capture_error(lambda: m.unlock("waiter"))
    assert m.state() == {"owner": "owner", "waiters": ["waiter"]}


@test("bounds concurrent permits with counting semaphores and wakes queued waiters")
async def _():
    sem = mod.CountingSemaphore(2, 2)
    assert sem.acquire("w1") == "acquired"
    assert sem.acquire("w2") == "acquired"
    assert sem.acquire("w3") == "queued"
    assert sem.state() == {"permits": 0, "max_permits": 2, "waiters": ["w3"]}

    assert sem.release() == "w3"
    assert sem.state() == {"permits": 0, "max_permits": 2, "waiters": []}
    assert sem.release() is None
    assert sem.release() is None
    assert sem.state()["permits"] == 2
    await capture_error(lambda: sem.release())


@test("recommends spinlocks only when lock hold time is shorter than context switch round trip")
async def _():
    short_hold = mod.compare_spin_vs_sleep(
        {"hold_duration_ns": 190.0, "context_switch_ns": 1500.0, "spin_poll_ns": 25.0}
    )
    assert short_hold == {
        "spin_cpu_burn_ns": approx(200.0, abs=1e-9, rel=0),
        "spin_wakeup_latency_ns": approx(200.0, abs=1e-9, rel=0),
        "sleep_cpu_burn_ns": approx(3000.0, abs=1e-9, rel=0),
        "sleep_wakeup_latency_ns": approx(3190.0, abs=1e-9, rel=0),
        "recommended": "spinlock",
    }

    long_hold = mod.compare_spin_vs_sleep(
        {"hold_duration_ns": 5000.0, "context_switch_ns": 1500.0, "spin_poll_ns": 25.0}
    )
    assert long_hold["recommended"] == "mutex"

    await capture_error(
        lambda: mod.compare_spin_vs_sleep(
            {"hold_duration_ns": 0.0, "context_switch_ns": 100.0, "spin_poll_ns": 10.0}
        )
    )
    await capture_error(lambda: mod.CountingSemaphore(2, 3))
