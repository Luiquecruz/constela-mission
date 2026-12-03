# beginner mistake: failing to split a compressed edge when keys share only a partial prefix
@test("splits compressed edges cleanly on diverging and prefix keys")
def _():
    tree = mod.RadixTree()
    tree.insert("romane", "v1")
    assert tree.stats() == {"size": 1, "node_count": 2, "compressed_edges": 1}

    tree.insert("romanus", "v2")
    tree.insert("rom", "v3")
    tree.insert("rom", "v3-updated")

    assert tree.get("romane") == {"found": True, "value": "v1"}
    assert tree.get("romanus") == {"found": True, "value": "v2"}
    assert tree.get("rom") == {"found": True, "value": "v3-updated"}
    assert tree.get("roma") == {"found": False, "value": None}
    assert tree.stats()["size"] == 3
    assert tree.stats()["node_count"] == 5


@test("resolves longest matching route prefix accurately")
def _():
    router = mod.RadixTree()
    router.insert("/api", "api-root")
    router.insert("/api/v1/users", "users-v1")
    router.insert("/api/v1/users/profile", "user-profile")

    assert router.longest_prefix_match("/api/v1/users/42") == {
        "matched_key": "/api/v1/users",
        "value": "users-v1",
    }
    assert router.longest_prefix_match("/api/v1/other") == {
        "matched_key": "/api",
        "value": "api-root",
    }
    assert router.longest_prefix_match("/health") == {
        "matched_key": None,
        "value": None,
    }


@test("merges single child chains back together after deletion")
def _():
    tree = mod.RadixTree()
    tree.insert("romane", "1")
    tree.insert("romanus", "2")
    assert tree.stats()["node_count"] == 4

    assert tree.delete("roman") is False
    assert tree.delete("romanus") is True
    assert tree.stats() == {"size": 1, "node_count": 2, "compressed_edges": 1}
    assert tree.get("romane") == {"found": True, "value": "1"}

    assert tree.delete("romane") is True
    assert tree.stats() == {"size": 0, "node_count": 1, "compressed_edges": 0}


@test("rejects empty keys and non string inputs")
async def _():
    tree = mod.RadixTree()
    await capture_error(lambda: tree.insert("", "v"))
    await capture_error(lambda: tree.insert(123, "v"))
    await capture_error(lambda: tree.insert("ok", 123))
    await capture_error(lambda: tree.get(""))
    await capture_error(lambda: tree.longest_prefix_match(None))
    await capture_error(lambda: tree.delete(""))
