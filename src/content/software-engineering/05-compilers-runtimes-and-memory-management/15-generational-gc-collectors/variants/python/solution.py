from __future__ import annotations

from collections import deque


def _is_int(value: object) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


class GenerationalGc:
    def __init__(self, config: dict) -> None:
        if not isinstance(config, dict):
            raise ValueError("config must be a dict")
        eden = config.get("eden_capacity_bytes")
        promo = config.get("promotion_age")
        if not _is_int(eden) or eden < 1 or eden > 100_000_000:
            raise ValueError("eden_capacity_bytes must be an int between 1 and 100,000,000")
        if not _is_int(promo) or promo < 1 or promo > 10:
            raise ValueError("promotion_age must be an int between 1 and 10")

        self._eden_capacity_bytes: int = eden
        self._promotion_age: int = promo
        self._heap: dict[str, dict] = {}
        self._roots: set[str] = set()
        self._remembered: dict[str, set[str]] = {}
        self._minor_collections = 0
        self._major_collections = 0
        self._total_promotions = 0

    def _require(self, obj_id: object) -> dict:
        if not isinstance(obj_id, str) or obj_id not in self._heap:
            raise ValueError(f"Unknown or collected object id: {obj_id!r}")
        return self._heap[obj_id]

    def _rebuild_remembered(self) -> None:
        self._remembered.clear()
        for from_id, from_node in self._heap.items():
            if from_node["gen"] != 2:
                continue
            for to_id in from_node["outgoing"]:
                to_node = self._heap.get(to_id)
                if to_node is not None and to_node["gen"] < 2:
                    self._remembered.setdefault(from_id, set()).add(to_id)

    def allocate(self, obj_id: str, size_bytes: int) -> None:
        if not isinstance(obj_id, str) or len(obj_id.strip()) == 0:
            raise ValueError("obj_id must be a non-empty string")
        if obj_id in self._heap:
            raise ValueError(f"Duplicate object id: {obj_id}")
        if not _is_int(size_bytes) or size_bytes < 1 or size_bytes > self._eden_capacity_bytes:
            raise ValueError("size_bytes must be between 1 and eden_capacity_bytes")
        self._heap[obj_id] = {"size_bytes": size_bytes, "gen": 0, "age": 0, "outgoing": set()}

    def add_root(self, obj_id: str) -> None:
        self._require(obj_id)
        self._roots.add(obj_id)

    def remove_root(self, obj_id: str) -> None:
        self._require(obj_id)
        self._roots.discard(obj_id)

    def add_reference(self, from_id: str, to_id: str) -> None:
        from_node = self._require(from_id)
        to_node = self._require(to_id)
        from_node["outgoing"].add(to_id)
        if from_node["gen"] == 2 and to_node["gen"] < 2:
            self._remembered.setdefault(from_id, set()).add(to_id)

    def remove_reference(self, from_id: str, to_id: str) -> None:
        from_node = self._require(from_id)
        self._require(to_id)
        from_node["outgoing"].discard(to_id)
        targets = self._remembered.get(from_id)
        if targets is not None:
            targets.discard(to_id)
            if len(targets) == 0:
                del self._remembered[from_id]

    def minor_collect(self) -> dict:
        self._minor_collections += 1
        marked_young: set[str] = set()
        queue: deque[str] = deque()

        for root_id in self._roots:
            node = self._heap.get(root_id)
            if node is not None and node["gen"] < 2 and root_id not in marked_young:
                marked_young.add(root_id)
                queue.append(root_id)

        remembered_scanned = 0
        for from_id, targets in self._remembered.items():
            from_node = self._heap.get(from_id)
            if from_node is None or from_node["gen"] != 2:
                continue
            for to_id in targets:
                to_node = self._heap.get(to_id)
                if to_node is not None and to_node["gen"] < 2:
                    remembered_scanned += 1
                    if to_id not in marked_young:
                        marked_young.add(to_id)
                        queue.append(to_id)

        while queue:
            curr_id = queue.popleft()
            curr = self._heap.get(curr_id)
            if curr is None:
                continue
            for nxt_id in curr["outgoing"]:
                nxt = self._heap.get(nxt_id)
                if nxt is not None and nxt["gen"] < 2 and nxt_id not in marked_young:
                    marked_young.add(nxt_id)
                    queue.append(nxt_id)

        dead_young = [
            obj_id
            for obj_id, node in self._heap.items()
            if node["gen"] < 2 and obj_id not in marked_young
        ]
        reclaimed_bytes = 0
        for dead_id in dead_young:
            reclaimed_bytes += self._heap[dead_id]["size_bytes"]
            del self._heap[dead_id]
            self._roots.discard(dead_id)

        dead_set = set(dead_young)
        for node in self._heap.values():
            node["outgoing"].difference_update(dead_set)

        promoted_ids: list[str] = []
        for obj_id in marked_young:
            node = self._heap[obj_id]
            node["age"] += 1
            if node["age"] >= self._promotion_age:
                node["gen"] = 2
                promoted_ids.append(obj_id)
                self._total_promotions += 1
            else:
                node["gen"] = 1

        self._rebuild_remembered()
        promoted_ids.sort()
        return {
            "reclaimed_count": len(dead_young),
            "reclaimed_bytes": reclaimed_bytes,
            "promoted_count": len(promoted_ids),
            "promoted_ids": promoted_ids,
            "remembered_roots_scanned": remembered_scanned,
        }

    def major_collect(self) -> dict:
        self._major_collections += 1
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

        dead = [obj_id for obj_id in self._heap if obj_id not in marked]
        reclaimed_bytes = 0
        for dead_id in dead:
            reclaimed_bytes += self._heap[dead_id]["size_bytes"]
            del self._heap[dead_id]
            self._roots.discard(dead_id)

        dead_set = set(dead)
        live_bytes = 0
        for node in self._heap.values():
            live_bytes += node["size_bytes"]
            node["outgoing"].difference_update(dead_set)

        self._rebuild_remembered()
        return {
            "reclaimed_count": len(dead),
            "reclaimed_bytes": reclaimed_bytes,
            "live_count": len(self._heap),
            "live_bytes": live_bytes,
        }

    def stats(self) -> dict:
        g0 = g1 = g2 = 0
        for node in self._heap.values():
            if node["gen"] == 0:
                g0 += 1
            elif node["gen"] == 1:
                g1 += 1
            else:
                g2 += 1
        rem_size = sum(len(targets) for targets in self._remembered.values())
        return {
            "gen0_count": g0,
            "gen1_count": g1,
            "gen2_count": g2,
            "remembered_set_size": rem_size,
            "minor_collections": self._minor_collections,
            "major_collections": self._major_collections,
            "total_promotions": self._total_promotions,
        }
