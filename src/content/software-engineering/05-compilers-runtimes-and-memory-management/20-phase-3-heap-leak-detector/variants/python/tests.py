DEFAULT_CONFIG = {
    "min_growth_ticks": 2,
    "min_net_growth_bytes": 200,
    "min_retained_slope_bytes_per_tick": 10.0,
}


@test("detects steadily growing retained objects and identifies the leaking tag and retainer")
def _():
    report = mod.analyze_memory_traffic(
        [
            {
                "tick": 0,
                "roots": ["bus"],
                "nodes": [
                    {"id": "bus", "tag": "EventBus", "size_bytes": 50, "refs": ["l1"]},
                    {"id": "l1", "tag": "Listener", "size_bytes": 100, "refs": []},
                ],
            },
            {
                "tick": 10,
                "roots": ["bus"],
                "nodes": [
                    {"id": "bus", "tag": "EventBus", "size_bytes": 50, "refs": ["l1", "l2"]},
                    {"id": "l1", "tag": "Listener", "size_bytes": 100, "refs": []},
                    {"id": "l2", "tag": "Listener", "size_bytes": 200, "refs": []},
                ],
            },
            {
                "tick": 20,
                "roots": ["bus"],
                "nodes": [
                    {"id": "bus", "tag": "EventBus", "size_bytes": 50, "refs": ["l1", "l2", "l3"]},
                    {"id": "l1", "tag": "Listener", "size_bytes": 100, "refs": []},
                    {"id": "l2", "tag": "Listener", "size_bytes": 200, "refs": []},
                    {"id": "l3", "tag": "Listener", "size_bytes": 300, "refs": []},
                ],
            },
        ],
        DEFAULT_CONFIG,
    )

    assert report["leak_detected"] is True
    assert report["net_heap_growth_bytes"] == 500
    assert report["heap_slope_bytes_per_tick"] == approx(25.0, abs=1e-9, rel=0)
    assert report["consecutive_growth_ticks"] == 2
    assert report["suspect_tags"] == [
        {
            "tag": "Listener",
            "initial_bytes": 100,
            "final_bytes": 600,
            "net_growth_bytes": 500,
            "growth_ticks": 2,
            "slope_bytes_per_tick": approx(25.0, abs=1e-9, rel=0),
        }
    ]
    assert report["top_retainers"][0] == {
        "id": "bus",
        "tag": "EventBus",
        "final_shallow_bytes": 50,
        "final_retained_bytes": 650,
        "retained_growth_bytes": 500,
    }


# beginner mistake: flagging large static caches by absolute size instead of sustained growth across snapshots
@test("ignores large steady state caches that do not grow across snapshots")
def _():
    report = mod.analyze_memory_traffic(
        [
            {
                "tick": 0,
                "roots": ["cache"],
                "nodes": [{"id": "cache", "tag": "RoutingCache", "size_bytes": 50000, "refs": []}],
            },
            {
                "tick": 10,
                "roots": ["cache"],
                "nodes": [{"id": "cache", "tag": "RoutingCache", "size_bytes": 50000, "refs": []}],
            },
            {
                "tick": 20,
                "roots": ["cache"],
                "nodes": [{"id": "cache", "tag": "RoutingCache", "size_bytes": 50000, "refs": []}],
            },
        ],
        DEFAULT_CONFIG,
    )

    assert report == {
        "leak_detected": False,
        "net_heap_growth_bytes": 0,
        "heap_slope_bytes_per_tick": approx(0.0, abs=1e-9, rel=0),
        "consecutive_growth_ticks": 0,
        "suspect_tags": [],
        "top_retainers": [],
    }


@test("filters out unreachable garbage before computing leak slopes")
def _():
    report = mod.analyze_memory_traffic(
        [
            {
                "tick": 0,
                "roots": ["root"],
                "nodes": [{"id": "root", "tag": "App", "size_bytes": 100, "refs": []}],
            },
            {
                "tick": 5,
                "roots": ["root"],
                "nodes": [
                    {"id": "root", "tag": "App", "size_bytes": 100, "refs": []},
                    {"id": "dead1", "tag": "TempDto", "size_bytes": 5000, "refs": []},
                ],
            },
            {
                "tick": 10,
                "roots": ["root"],
                "nodes": [
                    {"id": "root", "tag": "App", "size_bytes": 100, "refs": []},
                    {"id": "dead1", "tag": "TempDto", "size_bytes": 5000, "refs": ["dead2"]},
                    {"id": "dead2", "tag": "TempDto", "size_bytes": 5000, "refs": ["dead1"]},
                ],
            },
        ],
        DEFAULT_CONFIG,
    )

    assert report["leak_detected"] is False
    assert report["net_heap_growth_bytes"] == 0
    assert report["suspect_tags"] == []
    assert report["top_retainers"] == []


@test("rejects fewer than two snapshots, non monotonic ticks, and invalid thresholds")
async def _():
    await capture_error(
        lambda: mod.analyze_memory_traffic([{"tick": 0, "roots": [], "nodes": []}], DEFAULT_CONFIG)
    )
    await capture_error(
        lambda: mod.analyze_memory_traffic(
            [{"tick": 10, "roots": [], "nodes": []}, {"tick": 10, "roots": [], "nodes": []}],
            DEFAULT_CONFIG,
        )
    )
    await capture_error(
        lambda: mod.analyze_memory_traffic(
            [{"tick": 0, "roots": [], "nodes": []}, {"tick": 10, "roots": [], "nodes": []}],
            {**DEFAULT_CONFIG, "min_growth_ticks": 0},
        )
    )
    await capture_error(
        lambda: mod.analyze_memory_traffic(
            [{"tick": 0, "roots": [], "nodes": []}, {"tick": 10, "roots": [], "nodes": []}],
            {**DEFAULT_CONFIG, "min_retained_slope_bytes_per_tick": 0.0},
        )
    )
