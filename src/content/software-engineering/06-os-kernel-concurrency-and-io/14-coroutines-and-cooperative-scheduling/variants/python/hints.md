Use `collections.deque` for the runnable FIFO queue and a list for I/O-suspended tasks (`io_waiting`). Whenever an `AWAIT_IO` suspends a coroutine, schedule `ready_at_tick = ticks_elapsed + op["wait_ticks"]`.

---

Inside the task execution slice, track `continuous_compute` starting at `0`. Only `YIELD` or `AWAIT_IO` ends the slice; consecutive `COMPUTE` ops accumulate together into `continuous_compute`, tripping `hogging_tasks` once `continuous_compute > hog_warning_steps`.

---

If a woken I/O task already has `op_index >= len(ops)` (because `AWAIT_IO` was its final op), complete it immediately upon waking without re-adding to `runnable`.
