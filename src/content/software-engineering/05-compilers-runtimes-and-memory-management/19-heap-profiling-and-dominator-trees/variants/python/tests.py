@test("computes shallow and retained sizes across chains and subtrees")
def _():
    analysis = mod.analyze_heap_snapshot(
        {
            "roots": ["app"],
            "nodes": [
                {"id": "app", "size_bytes": 40, "refs": ["cache", "config"]},
                {"id": "cache", "size_bytes": 100, "refs": ["entryA", "entryB"]},
                {"id": "entryA", "size_bytes": 500, "refs": []},
                {"id": "entryB", "size_bytes": 300, "refs": []},
                {"id": "config", "size_bytes": 60, "refs": []},
            ],
        }
    )

    assert analysis["reachable_count"] == 5
    assert analysis["total_reachable_bytes"] == 1000
    assert analysis["nodes"] == [
        {"id": "app", "shallow_bytes": 40, "retained_bytes": 1000, "immediate_dominator": None},
        {"id": "cache", "shallow_bytes": 100, "retained_bytes": 900, "immediate_dominator": "app"},
        {"id": "entryA", "shallow_bytes": 500, "retained_bytes": 500, "immediate_dominator": "cache"},
        {"id": "entryB", "shallow_bytes": 300, "retained_bytes": 300, "immediate_dominator": "cache"},
        {"id": "config", "shallow_bytes": 60, "retained_bytes": 60, "immediate_dominator": "app"},
    ]


# beginner mistake: counting all reachable descendants instead of only strictly dominated nodes in retained size
@test("excludes diamond shared objects from a single branch retained size")
def _():
    analysis = mod.analyze_heap_snapshot(
        {
            "roots": ["router"],
            "nodes": [
                {"id": "router", "size_bytes": 20, "refs": ["svcA", "svcB"]},
                {"id": "svcA", "size_bytes": 30, "refs": ["sharedPool"]},
                {"id": "svcB", "size_bytes": 50, "refs": ["sharedPool"]},
                {"id": "sharedPool", "size_bytes": 1000, "refs": []},
            ],
        }
    )

    by_id = {n["id"]: n for n in analysis["nodes"]}
    assert by_id["svcA"] == {
        "id": "svcA",
        "shallow_bytes": 30,
        "retained_bytes": 30,
        "immediate_dominator": "router",
    }
    assert by_id["svcB"] == {
        "id": "svcB",
        "shallow_bytes": 50,
        "retained_bytes": 50,
        "immediate_dominator": "router",
    }
    assert by_id["sharedPool"] == {
        "id": "sharedPool",
        "shallow_bytes": 1000,
        "retained_bytes": 1000,
        "immediate_dominator": "router",
    }
    assert by_id["router"]["retained_bytes"] == 1100


@test("ignores unreachable nodes and handles cycles during dominator analysis")
def _():
    analysis = mod.analyze_heap_snapshot(
        {
            "roots": ["r"],
            "nodes": [
                {"id": "r", "size_bytes": 10, "refs": ["a"]},
                {"id": "a", "size_bytes": 20, "refs": ["b"]},
                {"id": "b", "size_bytes": 30, "refs": ["a"]},
                {"id": "dead1", "size_bytes": 9000, "refs": ["dead2"]},
                {"id": "dead2", "size_bytes": 9000, "refs": ["dead1"]},
            ],
        }
    )

    assert analysis["reachable_count"] == 3
    assert analysis["total_reachable_bytes"] == 60
    assert analysis["nodes"] == [
        {"id": "r", "shallow_bytes": 10, "retained_bytes": 60, "immediate_dominator": None},
        {"id": "a", "shallow_bytes": 20, "retained_bytes": 50, "immediate_dominator": "r"},
        {"id": "b", "shallow_bytes": 30, "retained_bytes": 30, "immediate_dominator": "a"},
    ]


@test("rejects duplicate node ids, negative sizes, and dangling references")
async def _():
    await capture_error(
        lambda: mod.analyze_heap_snapshot(
            {
                "roots": ["a"],
                "nodes": [
                    {"id": "a", "size_bytes": 10, "refs": []},
                    {"id": "a", "size_bytes": 20, "refs": []},
                ],
            }
        )
    )
    await capture_error(
        lambda: mod.analyze_heap_snapshot(
            {"roots": ["a"], "nodes": [{"id": "a", "size_bytes": -5, "refs": []}]}
        )
    )
    await capture_error(
        lambda: mod.analyze_heap_snapshot(
            {"roots": ["a"], "nodes": [{"id": "a", "size_bytes": 10, "refs": ["ghost"]}]}
        )
    )
    await capture_error(
        lambda: mod.analyze_heap_snapshot(
            {"roots": ["missingRoot"], "nodes": [{"id": "a", "size_bytes": 10, "refs": []}]}
        )
    )
