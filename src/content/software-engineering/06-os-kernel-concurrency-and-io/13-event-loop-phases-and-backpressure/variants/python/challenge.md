Implement an `EventLoopEngine` simulator in Python modeling ordered macrotask phases (`timers -> io -> check -> close`), bounded microtask draining (`max_microtasks_per_turn`), and two-threshold stream backpressure hysteresis (`low_water_mark` / `high_water_mark`).

Requirements for `EventLoopEngine(config: dict)`:
- `config` keys (strictly non-bool integers): `max_microtasks_per_turn >= 1`, `high_water_mark >= 1`, `0 <= low_water_mark < high_water_mark`.
- Queue methods (reject non-string or empty/whitespace `callback_id`, and `due_tick < 0`):
  - `schedule_timer(callback_id: str, due_tick: int) -> None`
  - `enqueue_io(callback_id: str) -> None`
  - `enqueue_check(callback_id: str) -> None`
  - `enqueue_close(callback_id: str) -> None`
  - `enqueue_microtask(callback_id: str) -> None`
- Backpressure methods (positive integer `bytes_count`):
  - `write_stream(bytes_count: int) -> dict`: Add to `buffered_bytes`; assert `backpressure_active = True` when `buffered_bytes >= high_water_mark`. Return `{"buffered_bytes": int, "apply_backpressure": bool}`.
  - `consume_stream(bytes_count: int) -> dict`: Drain `min(buffered_bytes, bytes_count)`; clear `backpressure_active = False` **only when** `buffered_bytes <= low_water_mark`. Return `{"drained_bytes": int, "buffered_bytes": int, "apply_backpressure": bool}`.
- `run_tick(current_tick: int) -> dict` (`current_tick >= 0`):
  - Execute due timers (`due_tick <= current_tick`, ordered by `(due_tick, seq)`), then `io`, `check`, and `close`.
  - After each of the 4 phases, drain FIFO microtasks up to `max_microtasks_per_turn` total per tick, leaving any overflow queued for future ticks.
  - Record executed callbacks as `{"phase": ..., "id": ...}` and return `{"tick": current_tick, "executed": [...], "microtasks_run": int, "microtask_budget_hit": bool, "pending_microtasks": int, "backpressure_active": bool}`.
