class MinPriorityQueue:
    def __init__(self) -> None:
        self._heap: list[tuple[float, int, str]] = []

    @property
    def size(self) -> int:
        return 0

    @property
    def is_empty(self) -> bool:
        return True

    def push(self, item_id: str, priority: float) -> int:
        # TODO: validate inputs, push with monotonic seq, sift up, return swaps
        return 0

    def pop(self) -> dict | None:
        # TODO: remove root, promote tail, sift down against smaller child
        return None

    def peek(self) -> dict | None:
        # TODO: return min item without removing or None
        return None


def schedule_top_k(items: list[dict], k: int) -> list[dict]:
    # TODO: validate inputs and return top k urgent items via MinPriorityQueue
    return []
