@test("extracts items in ascending priority order with fifo tie breaking")
def _():
    pq = mod.MinPriorityQueue()
    assert pq.is_empty is True
    assert pq.peek() is None
    assert pq.pop() is None

    assert pq.push("t1", 5) == 0
    assert pq.push("t2", 2) == 1
    assert pq.push("t3", 5) == 0
    assert pq.push("t4", 1) == 2
    assert pq.push("t5", 5) == 0

    assert pq.size == 5
    assert pq.peek() == {"id": "t4", "priority": 1}

    drained = []
    while not pq.is_empty:
        drained.append(pq.pop())
    assert drained == [
        {"id": "t4", "priority": 1},
        {"id": "t2", "priority": 2},
        {"id": "t1", "priority": 5},
        {"id": "t3", "priority": 5},
        {"id": "t5", "priority": 5},
    ]


# beginner mistake: sifting down against the left child instead of the smaller of both children
@test("selects the smaller child when restoring heap order during pop")
def _():
    pq = mod.MinPriorityQueue()
    pq.push("root", 1)
    pq.push("left", 10)
    pq.push("right", 2)
    pq.push("leaf", 8)

    assert pq.pop() == {"id": "root", "priority": 1}
    assert pq.peek() == {"id": "right", "priority": 2}
    assert pq.pop() == {"id": "right", "priority": 2}
    assert pq.pop() == {"id": "leaf", "priority": 8}
    assert pq.pop() == {"id": "left", "priority": 10}


@test("selects top k urgent tasks without sorting unrelated items")
def _():
    top = mod.schedule_top_k(
        [
            {"id": "low", "priority": 50},
            {"id": "critical-a", "priority": 1},
            {"id": "med", "priority": 10},
            {"id": "critical-b", "priority": 1},
        ],
        3,
    )
    assert top == [
        {"id": "critical-a", "priority": 1},
        {"id": "critical-b", "priority": 1},
        {"id": "med", "priority": 10},
    ]
    assert mod.schedule_top_k([], 5) == []


@test("rejects invalid priorities, non string identifiers, and negative limits")
async def _():
    pq = mod.MinPriorityQueue()
    await capture_error(lambda: pq.push("", 1))
    await capture_error(lambda: pq.push(123, 1))
    await capture_error(lambda: pq.push("ok", float("nan")))
    await capture_error(lambda: pq.push("ok", True))
    await capture_error(lambda: mod.schedule_top_k([], -1))
    await capture_error(lambda: mod.schedule_top_k([], False))
