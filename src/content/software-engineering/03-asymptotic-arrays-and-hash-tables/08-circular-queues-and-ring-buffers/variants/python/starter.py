class RingBuffer:
    def __init__(self, capacity: int, overflow_policy: str = "reject") -> None:
        # TODO: validate capacity and overflow_policy and initialize backing buffer
        self._capacity = 0

    @property
    def size(self) -> int:
        return 0

    @property
    def capacity(self) -> int:
        return 0

    @property
    def dropped_count(self) -> int:
        return 0

    @property
    def is_empty(self) -> bool:
        return True

    @property
    def is_full(self) -> bool:
        return False

    def enqueue(self, value: int) -> bool:
        # TODO: validate integer value and handle normal, reject, and overwrite paths
        return False

    def dequeue(self) -> int | None:
        # TODO: remove and return oldest item or None
        return None

    def peek(self) -> int | None:
        # TODO: return oldest item or None without removing
        return None

    def snapshot(self) -> list[int]:
        # TODO: return items in FIFO order
        return []
