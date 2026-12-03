from __future__ import annotations

from collections import deque


class MarkSweepCollector:
    def __init__(self) -> None:
        self._heap: dict[str, dict] = {}
        self._roots: set[str] = set()

    def _require(self, obj_id: object) -> dict:
        if not isinstance(obj_id, str) or obj_id not in self._heap:
            raise ValueError(f"Unknown or collected object id: {obj_id!r}")
        return self._heap[obj_id]

    def allocate(self, obj_id: str, size_bytes: int) -> None:
        if not isinstance(obj_id, str) or len(obj_id.strip()) == 0:
            raise ValueError("obj_id must be a non-empty string")
        if obj_id in self._heap:
            raise ValueError(f"Duplicate object id: {obj_id}")
        if (
            not isinstance(size_bytes, int)
            or isinstance(size_bytes, bool)
            or size_bytes < 1
            or size_bytes > 100_000_000
        ):
            raise ValueError("size_bytes must be an integer between 1 and 100,000,000")
        self._heap[obj_id] = {"size_bytes": size_bytes, "outgoing": set()}

    def add_root(self, obj_id: str) -> None:
        self._require(obj_id)
        self._roots.add(obj_id)

    def remove_root(self, obj_id: str) -> None:
        self._require(obj_id)
        self._roots.discard(obj_id)

    def add_reference(self, from_id: str, to_id: str) -> None:
        from_obj = self._require(from_id)
        self._require(to_id)
        from_obj["outgoing"].add(to_id)

    def remove_reference(self, from_id: str, to_id: str) -> None:
        from_obj = self._require(from_id)
        self._require(to_id)
        from_obj["outgoing"].discard(to_id)

    def collect(self) -> dict:
        marked: set[str] = set()
        queue: deque[str] = deque()

        for root_id in self._roots:
            if root_id in self._heap and root_id not in marked:
                marked.add(root_id)
                queue.append(root_id)

        while queue:
            curr_id = queue.popleft()
            curr = self._heap.get(curr_id)
            if curr is None:
                continue
            for nxt_id in curr["outgoing"]:
                if nxt_id in self._heap and nxt_id not in marked:
                    marked.add(nxt_id)
                    queue.append(nxt_id)

        reclaimed_ids = sorted(obj_id for obj_id in self._heap if obj_id not in marked)
        reclaimed_bytes = 0
        for dead_id in reclaimed_ids:
            reclaimed_bytes += self._heap[dead_id]["size_bytes"]
            del self._heap[dead_id]
            self._roots.discard(dead_id)

        dead_set = set(reclaimed_ids)
        live_bytes = 0
        for obj in self._heap.values():
            live_bytes += obj["size_bytes"]
            obj["outgoing"].difference_update(dead_set)

        return {
            "marked_count": len(marked),
            "swept_count": len(reclaimed_ids),
            "reclaimed_bytes": reclaimed_bytes,
            "live_bytes": live_bytes,
            "reclaimed_ids": reclaimed_ids,
        }

    def live_ids(self) -> list[str]:
        return sorted(self._heap.keys())
