Implement a cooperative coroutine runtime simulator (`CooperativeScheduler`) in Python modeling voluntary yielding (`YIELD`), asynchronous I/O suspension (`AWAIT_IO`), non-preemptive compute slices (`COMPUTE`), and CPU-hogging detection.

Requirements for `CooperativeScheduler(config: dict)`:
- Validate `config["hog_warning_steps"] >= 1` (non-bool integer).
- `spawn(task_id: str, ops: list[dict]) -> None`: Validate non-empty unique string `task_id` and non-empty `ops`. Valid ops:
  - `{"type": "COMPUTE", "steps": int}` (`steps >= 1`)
  - `{"type": "YIELD"}`
  - `{"type": "AWAIT_IO", "wait_ticks": int}` (`wait_ticks >= 1`)
- `run_until_complete(max_ticks: int = 1000) -> dict`: Simulate from `tick = 0`, waking I/O tasks at `ready_at_tick <= tick` ordered by `(ready_at_tick, io_seq)`, running each popped runnable task synchronously across `COMPUTE` ops without preemption until hitting `YIELD`, `AWAIT_IO`, or completion. Return:
  `{"ticks_elapsed": int, "total_compute_steps": int, "yield_count": int, "io_suspensions": int, "completed_order": list[str], "hogging_tasks": list[str], "max_continuous_compute_steps": int}`.
  Raise `RuntimeError`/`ValueError` if `tick >= max_ticks` before all tasks finish.
