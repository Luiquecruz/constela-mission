Implement a bounded contiguous `RingBuffer` class in Python supporting modular wrap-around and explicit overflow policies:

- `RingBuffer(capacity: int, overflow_policy: str = "reject")`
  - Rejects `bool` or `capacity` outside `1..100_000`, or policies other than `"reject"` / `"overwrite"`.
  - Exposes read-only properties `size`, `capacity`, `dropped_count`, `is_empty`, and `is_full`.
- `enqueue(value: int) -> bool`
  - Rejects non-int / `bool` `value`.
  - Stores at `tail`, wraps mod `capacity`, increments `size` when not full.
  - When full under `"reject"`: increments `dropped_count` and returns `False`.
  - When full under `"overwrite"`: overwrites oldest slot, advances BOTH `tail` and `head` mod `capacity`, increments `dropped_count`, keeps `size == capacity`, and returns `True`.
- `dequeue() -> int | None` — removes and returns oldest item or `None`.
- `peek() -> int | None` — returns oldest item without removing or `None`.
- `snapshot() -> list[int]` — returns active items in FIFO order from `head`.
