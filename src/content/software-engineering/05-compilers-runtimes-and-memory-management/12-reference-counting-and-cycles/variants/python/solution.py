from __future__ import annotations

from collections import deque


class RefCountHeap:
    def __init__(self) -> None:
        self._live: dict[str, dict] = {}
        self._reclaimed_total = 0

    def _get_node(self, obj_id: object) -> dict:
        if not isinstance(obj_id, str) or obj_id not in self._live:
            raise ValueError(f"Unknown or reclaimed object id: {obj_id!r}")
        return self._live[obj_id]

    def _decrement_and_cascade(self, start_id: str) -> int:
        freed_now = 0
        queue: deque[str] = deque([start_id])
        while queue:
            target_id = queue.popleft()
            node = self._live.get(target_id)
            if node is None:
                continue
            node["ref_count"] -= 1
            if node["ref_count"] == 0:
                children = list(node["outgoing"])
                node["outgoing"].clear()
                del self._live[target_id]
                self._reclaimed_total += 1
                freed_now += 1
                for child_id in children:
                    if child_id in self._live:
                        queue.append(child_id)
        return freed_now

    def allocate(self, obj_id: str, size_bytes: int) -> None:
        if not isinstance(obj_id, str) or len(obj_id.strip()) == 0:
            raise ValueError("obj_id must be a non-empty string")
        if obj_id in self._live:
            raise ValueError(f"Duplicate object id: {obj_id}")
        if (
            not isinstance(size_bytes, int)
            or isinstance(size_bytes, bool)
            or size_bytes < 1
            or size_bytes > 100_000_000
        ):
            raise ValueError("size_bytes must be an integer between 1 and 100,000,000")

        self._live[obj_id] = {
            "size_bytes": size_bytes,
            "root_refs": 1,
            "ref_count": 1,
            "outgoing": set(),
        }

    def add_edge(self, from_id: str, to_id: str) -> None:
        from_node = self._get_node(from_id)
        to_node = self._get_node(to_id)
        if to_id not in from_node["outgoing"]:
            from_node["outgoing"].add(to_id)
            to_node["ref_count"] += 1

    def remove_edge(self, from_id: str, to_id: str) -> int:
        from_node = self._get_node(from_id)
        self._get_node(to_id)
        if to_id not in from_node["outgoing"]:
            raise ValueError(f"Edge {from_id} -> {to_id} does not exist")
        from_node["outgoing"].remove(to_id)
        return self._decrement_and_cascade(to_id)

    def release_root(self, obj_id: str) -> int:
        node = self._get_node(obj_id)
        if node["root_refs"] <= 0:
            raise ValueError(f"Object {obj_id} already has zero root references")
        node["root_refs"] -= 1
        return self._decrement_and_cascade(obj_id)

    def detect_leaked_cycles(self) -> list[str]:
        visited: set[str] = set()
        queue: deque[str] = deque()

        for obj_id, node in self._live.items():
            if node["root_refs"] > 0:
                visited.add(obj_id)
                queue.append(obj_id)

        while queue:
            curr_id = queue.popleft()
            curr = self._live.get(curr_id)
            if curr is None:
                continue
            for nxt_id in curr["outgoing"]:
                if nxt_id not in visited and nxt_id in self._live:
                    visited.add(nxt_id)
                    queue.append(nxt_id)

        return sorted(obj_id for obj_id in self._live if obj_id not in visited)

    def stats(self) -> dict:
        live_bytes = sum(node["size_bytes"] for node in self._live.values())
        leaked = self.detect_leaked_cycles()
        leaked_bytes = sum(self._live[obj_id]["size_bytes"] for obj_id in leaked)
        return {
            "live_count": len(self._live),
            "reclaimed_count": self._reclaimed_total,
            "live_bytes": live_bytes,
            "leaked_cycle_ids": leaked,
            "leaked_bytes": leaked_bytes,
        }
