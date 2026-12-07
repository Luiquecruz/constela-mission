import math

_MAX_ITEMS = 100_000


def _comes_before(a: tuple[float, int, str], b: tuple[float, int, str]) -> bool:
    if a[0] != b[0]:
        return a[0] < b[0]
    return a[1] < b[1]


class MinPriorityQueue:
    def __init__(self) -> None:
        self._heap: list[tuple[float, int, str]] = []
        self._next_seq = 0

    @property
    def size(self) -> int:
        return len(self._heap)

    @property
    def is_empty(self) -> bool:
        return len(self._heap) == 0

    def push(self, item_id: str, priority: float) -> int:
        if not isinstance(item_id, str) or len(item_id) == 0:
            raise ValueError("item_id must be a non-empty str")
        if isinstance(priority, bool) or not isinstance(priority, (int, float)) or not math.isfinite(priority):
            raise ValueError("priority must be a finite number")

        self._heap.append((priority, self._next_seq, item_id))
        self._next_seq += 1
        idx = len(self._heap) - 1
        swaps = 0

        while idx > 0:
            parent = (idx - 1) // 2
            if not _comes_before(self._heap[idx], self._heap[parent]):
                break
            self._heap[parent], self._heap[idx] = self._heap[idx], self._heap[parent]
            idx = parent
            swaps += 1

        return swaps

    def pop(self) -> dict | None:
        if not self._heap:
            return None
        root = self._heap[0]
        tail = self._heap.pop()
        if self._heap:
            self._heap[0] = tail
            self._sift_down(0)
        return {"id": root[2], "priority": root[0]}

    def peek(self) -> dict | None:
        if not self._heap:
            return None
        root = self._heap[0]
        return {"id": root[2], "priority": root[0]}

    def _sift_down(self, idx: int) -> None:
        length = len(self._heap)
        while True:
            left = 2 * idx + 1
            right = 2 * idx + 2
            smallest = idx

            if left < length and _comes_before(self._heap[left], self._heap[smallest]):
                smallest = left
            if right < length and _comes_before(self._heap[right], self._heap[smallest]):
                smallest = right
            if smallest == idx:
                break
            self._heap[idx], self._heap[smallest] = self._heap[smallest], self._heap[idx]
            idx = smallest


def schedule_top_k(items: list[dict], k: int) -> list[dict]:
    if not isinstance(items, list) or len(items) > _MAX_ITEMS:
        raise ValueError("items must be a list with at most 100,000 elements")
    if isinstance(k, bool) or not isinstance(k, int) or k < 0:
        raise ValueError("k must be a non-negative int")

    pq = MinPriorityQueue()
    for item in items:
        if not isinstance(item, dict) or "id" not in item or "priority" not in item:
            raise ValueError("each item must be a dict with 'id' and 'priority'")
        pq.push(item["id"], item["priority"])

    out: list[dict] = []
    for _ in range(min(k, len(items))):
        popped = pq.pop()
        if popped is not None:
            out.append(popped)
    return out
