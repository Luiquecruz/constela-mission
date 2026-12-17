@test("detects classic two thread circular wait deadlocks and clears them on release")
def _():
    mgr = mod.LockManager(False)
    assert mgr.acquire("t1", "L1") == {"status": "acquired", "deadlocked": False, "cycle": None}
    assert mgr.acquire("t2", "L2") == {"status": "acquired", "deadlocked": False, "cycle": None}

    assert mgr.acquire("t1", "L2") == {"status": "blocked", "deadlocked": False, "cycle": None}
    assert mgr.acquire("t2", "L1") == {
        "status": "blocked",
        "deadlocked": True,
        "cycle": ["t1", "t2"],
    }
    assert mgr.detect_deadlocks() == [["t1", "t2"]]

    assert mgr.release("t2", "L2") == "t1"
    assert mgr.detect_deadlocks() == []


# beginner mistake: checking only two thread direct swaps instead of arbitrary multi hop cycles in the wait for graph
@test("detects three thread and multi hop circular wait cycles across locks")
def _():
    mgr = mod.LockManager(False)
    mgr.acquire("t1", "L1")
    mgr.acquire("t2", "L2")
    mgr.acquire("t3", "L3")

    assert mgr.acquire("t1", "L2") == {"status": "blocked", "deadlocked": False, "cycle": None}
    assert mgr.acquire("t2", "L3") == {"status": "blocked", "deadlocked": False, "cycle": None}
    assert mgr.acquire("t3", "L1") == {
        "status": "blocked",
        "deadlocked": True,
        "cycle": ["t1", "t2", "t3"],
    }
    assert mgr.detect_deadlocks() == [["t1", "t2", "t3"]]


@test("prevents circular wait deadlocks when canonical lock ordering is enforced")
async def _():
    mgr = mod.LockManager(True)
    assert mgr.acquire("t1", "A")["status"] == "acquired"
    assert mgr.acquire("t1", "B")["status"] == "acquired"
    mgr.release("t1", "B")
    mgr.release("t1", "A")

    assert mgr.acquire("t2", "B")["status"] == "acquired"
    await capture_error(lambda: mgr.acquire("t2", "A"))
    assert mgr.detect_deadlocks() == []


@test("rejects invalid lock identifiers, duplicate waiting, and non owner releases")
async def _():
    mgr = mod.LockManager(False)
    await capture_error(lambda: mgr.acquire("  ", "L1"))
    mgr.acquire("t1", "L1")
    await capture_error(lambda: mgr.acquire("t1", "L1"))
    await capture_error(lambda: mgr.release("t2", "L1"))

    mgr.acquire("t2", "L2")
    mgr.acquire("t2", "L1")
    await capture_error(lambda: mgr.acquire("t2", "L3"))
