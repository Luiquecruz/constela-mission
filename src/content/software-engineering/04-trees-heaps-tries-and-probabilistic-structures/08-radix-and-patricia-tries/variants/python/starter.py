class RadixTree:
    def insert(self, key: str, value: str) -> None:
        # TODO: validate inputs and insert with partial-prefix edge splitting
        pass

    def get(self, key: str) -> dict[str, bool | str | None]:
        # TODO: walk compressed edges and verify exact terminal match
        return {"found": False, "value": None}

    def longest_prefix_match(self, path: str) -> dict[str, str | None]:
        # TODO: walk matching edges and return deepest terminal prefix match
        return {"matched_key": None, "value": None}

    def delete(self, key: str) -> bool:
        # TODO: clear terminal state, prune leaves, and merge single-child edges
        return False

    def stats(self) -> dict[str, int]:
        # TODO: return size, node_count, compressed_edges
        return {"size": 0, "node_count": 1, "compressed_edges": 0}
