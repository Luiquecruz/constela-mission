# beginner mistake: treating any existing prefix path as a complete word without checking the terminal marker
@test("distinguishes exact word matches from shared prefixes")
def _():
    trie = mod.PrefixTrie()
    assert trie.starts_with("") is False

    trie.insert("application", "svc-app")
    assert trie.starts_with("app") is True
    assert trie.search("app") == {"found": False, "value": None}
    assert trie.search("application") == {"found": True, "value": "svc-app"}

    trie.insert("app", "short-app")
    trie.insert("app", "updated-app")
    assert trie.size == 2
    assert trie.search("app") == {"found": True, "value": "updated-app"}


@test("returns lexicographically ordered autocomplete matches up to limit")
def _():
    trie = mod.PrefixTrie()
    trie.insert("route/users", "1")
    trie.insert("route/auth", "2")
    trie.insert("route/billing", "3")
    trie.insert("route/admin", "4")
    trie.insert("health", "5")

    assert trie.autocomplete("route/", 2) == ["route/admin", "route/auth"]
    assert trie.autocomplete("route/", 10) == [
        "route/admin",
        "route/auth",
        "route/billing",
        "route/users",
    ]
    assert trie.autocomplete("missing", 5) == []
    assert trie.autocomplete("route/", 0) == []


@test("prunes orphaned trie nodes after deleting keys cleanly")
def _():
    trie = mod.PrefixTrie()
    trie.insert("car", "v1")
    trie.insert("card", "v2")
    assert trie.node_count == 5

    assert trie.delete("ca") is False
    assert trie.delete("card") is True
    assert trie.size == 1
    assert trie.node_count == 4
    assert trie.search("card") == {"found": False, "value": None}
    assert trie.search("car") == {"found": True, "value": "v1"}

    assert trie.delete("car") is True
    assert trie.size == 0
    assert trie.node_count == 1
    assert trie.starts_with("c") is False


@test("rejects empty keys, invalid limits, and non string inputs")
async def _():
    trie = mod.PrefixTrie()
    await capture_error(lambda: trie.insert("", "v"))
    await capture_error(lambda: trie.insert(123, "v"))
    await capture_error(lambda: trie.insert("ok", 123))
    await capture_error(lambda: trie.search(""))
    await capture_error(lambda: trie.autocomplete("a", -1))
    await capture_error(lambda: trie.autocomplete("a", True))
    await capture_error(lambda: trie.delete(""))
