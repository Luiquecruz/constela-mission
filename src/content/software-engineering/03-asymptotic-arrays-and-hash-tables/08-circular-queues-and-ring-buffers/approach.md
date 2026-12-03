1. Validate `capacity` (`1..100_000`) and `overflowPolicy` (`'reject'` or `'overwrite'`) inside the constructor and allocate a fixed-length backing array.
2. Track `head`, `tail`, `size`, and `droppedCount`, implementing `enqueue` with modular wrap-around and distinct `'reject'` vs. `'overwrite'` full-buffer branches.
3. Implement `dequeue`, `peek`, `snapshot`, and the state getters cleanly without shifting elements in memory.
