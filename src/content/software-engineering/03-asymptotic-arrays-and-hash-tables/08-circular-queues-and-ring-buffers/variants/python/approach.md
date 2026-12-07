1. Validate `capacity` (`1..100_000`) and `overflow_policy` in `__init__` and preallocate a fixed list `[0] * capacity`.
2. Maintain `_head`, `_tail`, `_size`, and `_dropped_count`, handling `"reject"` and `"overwrite"` cleanly on full enqueue.
3. Expose FIFO `dequeue`, `peek`, `snapshot`, and `@property` getters without modifying list length.
