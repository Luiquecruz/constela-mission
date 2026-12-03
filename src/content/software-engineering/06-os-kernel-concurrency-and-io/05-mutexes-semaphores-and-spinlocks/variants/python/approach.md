Use `collections.deque` for O(1) FIFO waiter queues inside `Mutex` and `CountingSemaphore`, and apply quantized ceiling spin polls vs. round-trip context switch costs in `compare_spin_vs_sleep`.
