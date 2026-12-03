## Cooperative Simulation Loop

At each tick starting from `0`:

1. Wake any task in `io_waiting` with `ready_at_tick <= ticks_elapsed` sorted by `(ready_at_tick, io_seq)`. If its `op_index` reached the end, append to `completed_order`; otherwise enqueue onto `runnable`.
2. Drain `runnable` FIFO:
   - `COMPUTE`: add `steps` to `total_compute_steps` and `continuous_compute`, update `max_continuous_compute_steps` and `hogging_tasks` if `continuous_compute > hog_warning_steps`, advance `op_index`.
   - `YIELD`: increment `yield_count`, advance `op_index`, pause the slice (`break`), and push back onto `runnable` if more ops remain (or mark finished).
   - `AWAIT_IO`: increment `io_suspensions`, advance `op_index`, compute `ready_at_tick = ticks_elapsed + wait_ticks`, append to `io_waiting`, and pause the slice (`break`).
3. Advance `ticks_elapsed += 1` until all tasks finish or `max_ticks` is reached.
