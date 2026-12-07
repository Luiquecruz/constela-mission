_MAX_CAPACITY = 100_000


class RingBuffer:
    def __init__(self, capacity: int, overflow_policy: str = "reject") -> None:
        if isinstance(capacity, bool) or not isinstance(capacity, int) or capacity < 1 or capacity > _MAX_CAPACITY:
            raise ValueError("capacity must be an integer between 1 and 100,000")
        if overflow_policy not in ("reject", "overwrite"):
            raise ValueError("overflow_policy must be 'reject' or 'overwrite'")
        self._capacity = capacity
        self._overflow_policy = overflow_policy
        self._buffer = [0] * capacity
        self._head = 0
        self._tail = 0
        self._size = 0
        self._dropped_count = 0

    @property
    def size(self) -> int:
        return self._size

    @property
    def capacity(self) -> int:
        return self._capacity

    @property
    def dropped_count(self) -> int:
        return self._dropped_count

    @property
    def is_empty(self) -> bool:
        return self._size == 0

    @property
    def is_full(self) -> bool:
        return self._size == self._capacity

    def enqueue(self, value: int) -> bool:
        if isinstance(value, bool) or not isinstance(value, int):
            raise ValueError("value must be an int")

        if self._size == self._capacity:
            self._dropped_count += 1
            if self._overflow_policy == "reject":
                return False
            self._buffer[self._tail] = value
            self._tail = (self._tail + 1) % self._capacity
            self._head = (self._head + 1) % self._capacity
            return True

        self._buffer[self._tail] = value
        self._tail = (self._tail + 1) % self._capacity
        self._size += 1
        return True

    def dequeue(self) -> int | None:
        if self._size == 0:
            return None
        value = self._buffer[self._head]
        self._head = (self._head + 1) % self._capacity
        self._size -= 1
        return value

    def peek(self) -> int | None:
        return None if self._size == 0 else self._buffer[self._head]

    def snapshot(self) -> list[int]:
        return [self._buffer[(self._head + i) % self._capacity] for i in range(self._size)]
