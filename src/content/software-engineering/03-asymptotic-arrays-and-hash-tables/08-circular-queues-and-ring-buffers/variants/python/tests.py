@test("supports basic enqueue, peek, dequeue, and wrap around in reject mode")
def _():
    q = mod.RingBuffer(3, "reject")
    assert q.is_empty is True
    assert q.dequeue() is None
    assert q.peek() is None

    assert q.enqueue(10) is True
    assert q.enqueue(20) is True
    assert q.enqueue(30) is True
    assert q.is_full is True
    assert q.enqueue(40) is False
    assert q.dropped_count == 1
    assert q.snapshot() == [10, 20, 30]

    assert q.dequeue() == 10
    assert q.peek() == 20
    assert q.enqueue(40) is True
    assert q.snapshot() == [20, 30, 40]


# beginner mistake: advancing tail during full-buffer overwrite without advancing head to the new oldest slot
@test("advances head alongside tail when overwriting oldest entries on overflow")
def _():
    q = mod.RingBuffer(3, "overwrite")
    q.enqueue(1)
    q.enqueue(2)
    q.enqueue(3)
    assert q.enqueue(4) is True
    assert q.enqueue(5) is True
    assert q.dropped_count == 2
    assert q.size == 3
    assert q.snapshot() == [3, 4, 5]
    assert q.dequeue() == 3
    assert q.dequeue() == 4
    assert q.dequeue() == 5
    assert q.is_empty is True


@test("handles alternating wrap around cycles across repeated drains")
def _():
    q = mod.RingBuffer(2, "reject")
    for round_idx in range(5):
        assert q.enqueue(round_idx * 10) is True
        assert q.enqueue(round_idx * 10 + 1) is True
        assert q.dequeue() == round_idx * 10
        assert q.dequeue() == round_idx * 10 + 1
    assert q.is_empty is True
    assert q.capacity == 2


@test("rejects invalid capacities, policies, and non integer items")
async def _():
    await capture_error(lambda: mod.RingBuffer(0))
    await capture_error(lambda: mod.RingBuffer(100_001))
    await capture_error(lambda: mod.RingBuffer(4, "drop-random"))
    await capture_error(lambda: mod.RingBuffer(True))
    q = mod.RingBuffer(2)
    await capture_error(lambda: q.enqueue(1.5))
    await capture_error(lambda: q.enqueue(False))
