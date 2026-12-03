@test("rebalances ascending and descending sequences with single rotations")
def _():
    ll = mod.AvlTree()
    assert ll.insert(30) == {"inserted": True, "rotations": []}
    assert ll.insert(20) == {"inserted": True, "rotations": []}
    assert ll.insert(10) == {"inserted": True, "rotations": ["right"]}
    assert ll.height() == 2
    assert ll.is_balanced() is True
    assert ll.in_order() == [10, 20, 30]

    rr = mod.AvlTree()
    for i in range(1, 16):
        rr.insert(i)
    assert rr.size == 15
    assert rr.height() == 4
    assert rr.is_balanced() is True
    assert rr.in_order() == list(range(1, 16))


# beginner mistake: applying a single rotation to a zig zag imbalance instead of a double rotation
@test("applies double rotations to left right and right left imbalances")
def _():
    lr = mod.AvlTree()
    lr.insert(30)
    lr.insert(10)
    assert lr.insert(20) == {"inserted": True, "rotations": ["left", "right"]}
    assert lr.height() == 2
    assert lr.is_balanced() is True
    assert lr.in_order() == [10, 20, 30]

    rl = mod.AvlTree()
    rl.insert(10)
    rl.insert(30)
    assert rl.insert(20) == {"inserted": True, "rotations": ["right", "left"]}
    assert rl.height() == 2
    assert rl.is_balanced() is True
    assert rl.in_order() == [10, 20, 30]


@test("ignores duplicate keys and preserves sorted traversal order")
def _():
    tree = mod.AvlTree()
    assert tree.height() == 0
    tree.insert(25)
    tree.insert(15)
    tree.insert(35)
    assert tree.insert(25) == {"inserted": False, "rotations": []}
    assert tree.size == 3
    assert tree.contains(15) is True
    assert tree.contains(99) is False


@test("rejects non integer keys during insert and lookup")
async def _():
    tree = mod.AvlTree()
    await capture_error(lambda: tree.insert(3.14))
    await capture_error(lambda: tree.insert(True))
    await capture_error(lambda: tree.contains(2.5))
    await capture_error(lambda: tree.contains(False))
