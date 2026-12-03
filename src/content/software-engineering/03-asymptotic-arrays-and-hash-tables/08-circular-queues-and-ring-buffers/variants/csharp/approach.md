1. Validate `capacity` (`1..100_000`) and `overflowPolicy` (`"reject"` or `"overwrite"`) in the constructor and allocate `new int[capacity]`.
2. Track `_head`, `_tail`, `_size`, and `_droppedCount` across `Enqueue` and `Dequeue`.
3. Implement `Peek`, `Snapshot`, and read-only status properties cleanly.
