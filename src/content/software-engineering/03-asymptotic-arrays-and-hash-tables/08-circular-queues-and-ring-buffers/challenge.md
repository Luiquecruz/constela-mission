Implement a bounded contiguous `RingBuffer` class in TypeScript supporting modular wrap-around and explicit overflow policies:

- `new RingBuffer(capacity: number, overflowPolicy: 'reject' | 'overwrite' = 'reject')`
  - Rejects `capacity` outside integer `1..100_000` or invalid `overflowPolicy`.
  - Exposes read-only getters `size`, `capacity`, `droppedCount`, `isEmpty`, and `isFull`.
- `enqueue(value: number): boolean`
  - Rejects non-safe-integer `value`.
  - When not full: stores `value` at `tail`, updates `tail = (tail + 1) % capacity`, increments `size`, and returns `true`.
  - When full with `'reject'`: increments `droppedCount`, leaves existing items untouched, and returns `false`.
  - When full with `'overwrite'`: writes `value` at `tail`, advances BOTH `tail` and `head` modulo `capacity`, increments `droppedCount`, keeps `size === capacity`, and returns `true`.
- `dequeue(): number | null` — removes and returns the oldest value at `head` (advancing `head` and decrementing `size`), or `null` if empty.
- `peek(): number | null` — returns the oldest value without removing it, or `null` if empty.
- `snapshot(): number[]` — returns queued elements in FIFO order from `head` without mutating buffer state.
