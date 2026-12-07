class PrefixTrie:
    @property
    def size(self) -> int:
        return 0

    @property
    def node_count(self) -> int:
        return 1

    def insert(self, word: str, value: str) -> None:
        # TODO: validate inputs, build nodes, set terminal and value
        pass

    def search(self, word: str) -> dict[str, bool | str | None]:
        # TODO: verify path AND terminal marker
        return {"found": False, "value": None}

    def starts_with(self, prefix: str) -> bool:
        # TODO: return True if trie is non-empty and prefix path exists
        return False

    def autocomplete(self, prefix: str, limit: int = 10) -> list[str]:
        # TODO: return up to limit matching keys in sorted ordinal order
        return []

    def delete(self, word: str) -> bool:
        # TODO: unmark terminal and prune orphaned ancestor nodes
        return False
