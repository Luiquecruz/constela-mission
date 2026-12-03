Implement a bounded contiguous `RingBuffer` class in C# supporting modular wrap-around and explicit overflow policies:

- `new RingBuffer(int capacity, string overflowPolicy = "reject")`
  - Rejects `capacity` outside `1..100_000` (`ArgumentOutOfRangeException`) and policies other than `"reject"` / `"overwrite"` (`ArgumentException`).
  - Exposes read-only properties `Size`, `Capacity`, `DroppedCount`, `IsEmpty`, and `IsFull`.
- `bool Enqueue(int value)`
  - When not full: stores `value` at `tail`, updates `tail = (tail + 1) % Capacity`, increments `Size`, returns `true`.
  - When full under `"reject"`: increments `DroppedCount`, returns `false`.
  - When full under `"overwrite"`: writes `value` at `tail`, advances BOTH `tail` and `head` modulo `Capacity`, increments `DroppedCount`, returns `true`.
- `int? Dequeue()`, `int? Peek()`, and `IReadOnlyList<int> Snapshot()` returning items in FIFO order from `head`.
